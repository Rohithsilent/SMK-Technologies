// Vercel Serverless Function: Authoritative server-side OA grading & hidden-test execution.
// Reads sample tests from `oa_problems/{problemId}` and hidden tests strictly from
// `oa_problem_tests/{problemId}` via Admin SDK, never trusting client-supplied test cases.

import { randomUUID } from "node:crypto"
import vm from "node:vm"
import { FieldValue } from "firebase-admin/firestore"
import {
  applyStandardHeaders,
  checkRateLimit,
  fetchWithTimeout,
  getClientIp,
  isAllowedOrigin,
  isValidDocId,
  isValidIdentifier,
  requireVerifiedAuth,
  type ApiRequest,
  type ApiResponse,
} from "../_lib/server.js"

interface TestCaseRow {
  id: string
  label: string
  args: unknown[]
  expected: unknown
  hidden?: boolean
  compareUnordered?: boolean
}

interface SubmitOaBody {
  assessmentId?: string
  problemId?: string
  language?: "javascript" | "python" | "cpp" | "java"
  code?: string
}

function deepEqual(a: unknown, b: unknown, unordered = false): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== typeof b || a === null || b === null) return false
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    if (unordered) {
      const cmp = (x: unknown, y: unknown) =>
        typeof x === "number" && typeof y === "number"
          ? x - y
          : JSON.stringify(x).localeCompare(JSON.stringify(y))
      const sa = [...a].sort(cmp)
      const sb = [...b].sort(cmp)
      return sa.every((v, i) => deepEqual(v, sb[i], false))
    }
    return a.every((v, i) => deepEqual(v, b[i], false))
  }
  return false
}

function parseTests(raw: unknown): TestCaseRow[] {
  if (typeof raw !== "string" || !raw.trim()) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is TestCaseRow =>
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

function runJsInVm(
  code: string,
  fnName: string,
  cases: TestCaseRow[],
): {
  compileError?: string
  outcomes: Array<{
    id: string
    label: string
    hidden: boolean
    passed: boolean
    inputDisplay: string
    expectedDisplay: string
    actualDisplay: string
    error?: string
    runtimeMs: number
  }>
  totalRuntimeMs: number
} {
  const sandbox = Object.create(null) as Record<string, unknown>
  const context = vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false },
  })
  try {
    const script = new vm.Script(
      `"use strict";\n${code}\n;typeof ${fnName} === "function" ? ${fnName} : null;`,
    )
    const fn = script.runInContext(context, { timeout: 1000 }) as unknown
    if (typeof fn !== "function") {
      return {
        compileError: `Expected function ${fnName}() was not defined.`,
        outcomes: [],
        totalRuntimeMs: 0,
      }
    }
    let totalMs = 0
    const outcomes = cases.map((tc) => {
      const clonedArgs = JSON.parse(JSON.stringify(tc.args)) as unknown[]
      const t0 = performance.now()
      try {
        // Call inside VM timeout guard
        sandbox.__smkArgs = clonedArgs
        sandbox.__smkFn = fn
        const actual = new vm.Script("__smkFn(...__smkArgs)").runInContext(context, {
          timeout: 1500,
        })
        const dt = Math.max(0.05, Number((performance.now() - t0).toFixed(2)))
        totalMs += dt
        const passed = deepEqual(actual, tc.expected, tc.compareUnordered)
        return {
          id: tc.id,
          label: tc.hidden ? "Hidden edge case" : tc.label,
          hidden: Boolean(tc.hidden),
          passed,
          inputDisplay: tc.hidden ? "Hidden" : tc.args.map((a) => JSON.stringify(a)).join(", "),
          expectedDisplay: tc.hidden ? "Hidden" : JSON.stringify(tc.expected),
          actualDisplay: tc.hidden ? (passed ? "Passed" : "Failed") : JSON.stringify(actual),
          runtimeMs: dt,
        }
      } catch (err) {
        const dt = Math.max(0.05, Number((performance.now() - t0).toFixed(2)))
        totalMs += dt
        return {
          id: tc.id,
          label: tc.hidden ? "Hidden edge case" : tc.label,
          hidden: Boolean(tc.hidden),
          passed: false,
          inputDisplay: tc.hidden ? "Hidden" : tc.args.map((a) => JSON.stringify(a)).join(", "),
          expectedDisplay: tc.hidden ? "Hidden" : JSON.stringify(tc.expected),
          actualDisplay: tc.hidden ? "Failed" : "Runtime Error",
          error: tc.hidden ? undefined : err instanceof Error ? err.message : String(err),
          runtimeMs: dt,
        }
      }
    })
    return { outcomes, totalRuntimeMs: Number(totalMs.toFixed(2)) }
  } catch (err) {
    return {
      compileError: err instanceof Error ? err.message : String(err),
      outcomes: [],
      totalRuntimeMs: 0,
    }
  }
}

async function runPythonViaJudge0(
  code: string,
  fnName: string,
  cases: TestCaseRow[],
): Promise<{
  compileError?: string
  outcomes: Array<{
    id: string
    label: string
    hidden: boolean
    passed: boolean
    inputDisplay: string
    expectedDisplay: string
    actualDisplay: string
    error?: string
    runtimeMs: number
  }>
  totalRuntimeMs: number
} | null> {
  const judge0Url = process.env.JUDGE0_API_URL?.replace(/\/+$/, "")
  if (!judge0Url) return null
  const harness = [
    "import json",
    code,
    `__cases = json.loads(${JSON.stringify(JSON.stringify(cases))})`,
    "__out = []",
    `for __tc in __cases:`,
    "  try:",
    `    __actual = ${fnName}(*__tc["args"])`,
    '    __out.append({"id": __tc["id"], "actual": __actual})',
    "  except Exception as __exc:",
    '    __out.append({"id": __tc["id"], "error": type(__exc).__name__ + ": " + str(__exc)})',
    'print("__SMK_JSON__" + json.dumps(__out))',
  ].join("\n")

  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (process.env.JUDGE0_AUTH_TOKEN) headers["X-Auth-Token"] = process.env.JUDGE0_AUTH_TOKEN
  if (process.env.JUDGE0_API_KEY) headers["X-RapidAPI-Key"] = process.env.JUDGE0_API_KEY
  if (process.env.JUDGE0_API_HOST) headers["X-RapidAPI-Host"] = process.env.JUDGE0_API_HOST

  const isOnlineCompiler = judge0Url.includes("onlinecompiler.io")
  const pythonLanguageId = isOnlineCompiler ? 113 : 71
  const t0 = Date.now()
  const resp = await fetchWithTimeout(
    `${judge0Url}/submissions?base64_encoded=false&wait=true`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        source_code: harness,
        language_id: pythonLanguageId,
        cpu_time_limit: 4,
      }),
    },
    10_000,
  )
  if (!resp.ok) return null
  const data = (await resp.json()) as {
    stdout?: string | null
    stderr?: string | null
    compile_output?: string | null
  }
  const totalRuntimeMs = Math.max(1, Date.now() - t0)
  if (data.compile_output || data.stderr) {
    return {
      compileError: (data.compile_output || data.stderr || "").trim().slice(0, 4000),
      outcomes: [],
      totalRuntimeMs,
    }
  }
  const markerLine = (data.stdout ?? "")
    .split(/\r?\n/)
    .find((line) => line.startsWith("__SMK_JSON__"))
  if (!markerLine) {
    return { compileError: "Missing test harness output.", outcomes: [], totalRuntimeMs }
  }
  const parsed = JSON.parse(markerLine.slice("__SMK_JSON__".length)) as Array<{
    id: string
    actual?: unknown
    error?: string
  }>
  const outcomes = cases.map((tc) => {
    const match = parsed.find((r) => r.id === tc.id)
    const passed = Boolean(match && !match.error && deepEqual(match.actual, tc.expected, tc.compareUnordered))
    return {
      id: tc.id,
      label: tc.hidden ? "Hidden edge case" : tc.label,
      hidden: Boolean(tc.hidden),
      passed,
      inputDisplay: tc.hidden ? "Hidden" : tc.args.map((a) => JSON.stringify(a)).join(", "),
      expectedDisplay: tc.hidden ? "Hidden" : JSON.stringify(tc.expected),
      actualDisplay: tc.hidden
        ? passed
          ? "Passed"
          : "Failed"
        : match?.error
          ? "Runtime Error"
          : JSON.stringify(match?.actual),
      error: tc.hidden ? undefined : match?.error,
      runtimeMs: Number((totalRuntimeMs / Math.max(1, cases.length)).toFixed(2)),
    }
  })
  return { outcomes, totalRuntimeMs }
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

  const safeAssessmentId = isValidDocId(assessmentId) ? assessmentId : "oa-campus-live"

  try {
    const [userSnap, probSnap, hiddenSnap] = await Promise.all([
      db.collection("users").doc(decoded.uid).get(),
      db.collection("oa_problems").doc(problemId).get(),
      db.collection("oa_problem_tests").doc(problemId).get(),
    ])
    if (!probSnap.exists || !probSnap.data()?.published) {
      res.status(404).json({ error: "Published OA problem not found.", code: "problem_not_found" })
      return
    }
    const probData = probSnap.data() ?? {}
    let fnName = "solve"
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
    const allCases = [...publicCases, ...hiddenCases]
    if (allCases.length === 0) {
      res.status(400).json({ error: "Problem has no executable test cases configured." })
      return
    }

    let result: ReturnType<typeof runJsInVm> | null = null
    let engineLabel = "SMK Server VM"

    if (language === "javascript") {
      result = runJsInVm(code, fnName, allCases)
      engineLabel = "SMK Server JS Sandbox"
    } else if (language === "python") {
      result = await runPythonViaJudge0(code, fnName, allCases)
      engineLabel = "Judge0 Python 3"
    }

    if (!result) {
      res.status(501).json({
        error: `Server-side ${language} grading requires JUDGE0_API_URL to be configured.`,
        code: "language_not_configured",
      })
      return
    }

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
      engineLabel,
      passedCount,
      totalCount,
      allPassed,
      totalRuntimeMs: result.totalRuntimeMs,
      compileError: result.compileError,
      outcomes: result.outcomes,
      submissionId: subId,
    })
  } catch {
    res.status(500).json({ error: "Could not grade OA submission right now." })
  }
}
