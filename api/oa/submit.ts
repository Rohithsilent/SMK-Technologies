// Vercel Serverless Function: Authoritative server-side OA grading & hidden-test execution.
// Grades ALL 4 languages (Python, JavaScript, C++, Java) strictly via the remote sandbox
// (OnlineCompiler.io / Judge0 CE). Supports both Firestore `oa_problems` + `oa_problem_tests`
// and the 60 built-in server problem suites. Zero in-process VM execution; zero client forgery.

import { randomUUID } from "node:crypto"
import { FieldValue } from "firebase-admin/firestore"
import { BUILT_IN_OA_PROBLEMS } from "../_lib/builtInProblems.js"
import { executeViaRemoteSandbox, type RemoteTestCaseInput } from "../_lib/codeHarness.js"
import {
  applyStandardHeaders,
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  isValidDocId,
  isValidIdentifier,
  requireVerifiedAuth,
  type ApiRequest,
  type ApiResponse,
} from "../_lib/server.js"

interface SubmitOaBody {
  assessmentId?: string
  problemId?: string
  language?: "javascript" | "python" | "cpp" | "java"
  code?: string
}

function parseTests(raw: unknown): RemoteTestCaseInput[] {
  if (typeof raw !== "string" || !raw.trim()) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is RemoteTestCaseInput =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        Array.isArray(item.args) &&
        "expected" in item,
    )
  } catch {
    return []
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  applyStandardHeaders(res)
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" })
    return
  }
  if (!isAllowedOrigin(req)) {
    res.status(403).json({ error: "Origin not allowed." })
    return
  }

  const authCtx = await requireVerifiedAuth(req, res, { requireEmailVerified: true })
  if (!authCtx) return

  const { decoded, db } = authCtx
  const rate = checkRateLimit(`oasub:${decoded.uid}:${getClientIp(req)}`, 15, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many submissions. Please wait a minute and retry." })
    return
  }

  const { assessmentId, problemId, language, code } = (req.body ?? {}) as SubmitOaBody
  if (
    !isValidDocId(problemId) ||
    (language !== "javascript" && language !== "python" && language !== "cpp" && language !== "java") ||
    typeof code !== "string" ||
    code.trim().length === 0 ||
    code.length > 16000
  ) {
    res.status(400).json({ error: "Invalid OA submission payload." })
    return
  }

  try {
    const [userSnap, probSnap, hiddenSnap] = await Promise.all([
      db.collection("users").doc(decoded.uid).get(),
      db.collection("oa_problems").doc(problemId).get(),
      db.collection("oa_problem_tests").doc(problemId).get(),
    ])

    let fnName = "solve"
    let allCases: RemoteTestCaseInput[] = []
    let defaultAssessmentId = "oa-campus-live"

    if (probSnap.exists && probSnap.data()?.published) {
      const probData = probSnap.data() ?? {}
      try {
        const names = JSON.parse(String(probData.functionNamesJson || "{}")) as Record<string, string>
        if (isValidIdentifier(names[language])) fnName = names[language]
      } catch {
        // keep default
      }
      const publicCases = parseTests(probData.testCasesJson)
      const hiddenCases = hiddenSnap.exists
        ? parseTests(hiddenSnap.data()?.testCasesJson).map((tc) => ({ ...tc, hidden: true }))
        : []
      allCases = [...publicCases, ...hiddenCases]
    } else if (Object.prototype.hasOwnProperty.call(BUILT_IN_OA_PROBLEMS, problemId)) {
      const builtIn = BUILT_IN_OA_PROBLEMS[problemId]
      defaultAssessmentId = builtIn.assessmentId || defaultAssessmentId
      if (isValidIdentifier(builtIn.functionNames[language])) {
        fnName = builtIn.functionNames[language]
      }
      allCases = builtIn.testCases
    } else {
      res.status(404).json({ error: "Published OA problem not found.", code: "problem_not_found" })
      return
    }

    if (allCases.length === 0) {
      res.status(400).json({ error: "Problem has no executable test cases configured." })
      return
    }

    const result = await executeViaRemoteSandbox(language, code, fnName, allCases, 12_000)
    if (!result) {
      res.status(501).json({
        error: "Server-side grading requires JUDGE0_API_URL (e.g. OnlineCompiler.io) to be configured.",
        code: "grader_not_configured",
      })
      return
    }

    const safeAssessmentId = isValidDocId(assessmentId) ? assessmentId : defaultAssessmentId
    const passedCount = result.outcomes.filter((o) => o.passed).length
    const totalCount = allCases.length
    const allPassed = !result.compileError && passedCount === totalCount
    const status = allPassed ? "passed" : passedCount > 0 ? "partial" : "failed"
    const userData = userSnap.data() ?? {}

    const subId = `oasub-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`
    await db.collection("oa_submissions").doc(subId).set({
      assessmentId: safeAssessmentId,
      problemId,
      userId: decoded.uid,
      collegeId: String(userData.collegeId || "").slice(0, 128),
      cohortId: String(userData.cohortId || "").slice(0, 128),
      language,
      sourceCode: code,
      passedCount,
      totalCount,
      runtimeMs: Math.min(60000, Math.max(0, Math.round(result.totalRuntimeMs))),
      status,
      submittedAt: FieldValue.serverTimestamp(),
    })

    res.status(200).json({
      language,
      engineLabel: result.engineLabel,
      passedCount,
      totalCount,
      allPassed,
      totalRuntimeMs: result.totalRuntimeMs,
      compileError: result.compileError,
      outcomes: result.outcomes,
      submissionId: subId,
    })
  } catch (err) {
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "Remote grading timed out. Please retry."
        : "Could not grade OA submission right now."
    res.status(502).json({ error: message })
  }
}
