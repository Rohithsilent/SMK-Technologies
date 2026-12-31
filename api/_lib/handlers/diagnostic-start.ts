// POST /api/diagnostic/start
// Starts a hybrid-adaptive diagnostic session with HMAC-signed stateless state.
// Supports personalized "full" (12 items), "focus" (6 weak-axis items), and "axis" drills
// for signed-in students, while honoring 24h cooldown for official TPO-recorded attempts.

import { randomUUID } from "node:crypto"
import { SERVER_DIAGNOSTIC_BANK } from "../diagnosticBank.js"
import { SERVER_DEBUG_POOL, type DebugLang } from "../diagnosticDebugPool.js"
import {
  computeStudentPriorContext,
  countAxes,
  OBJECTIVE_AXES,
  selectDebugTaskId,
  selectNextItem,
  type IrtAxis,
  type IrtObjectiveAxis,
  type IrtTier,
  type IrtYear,
  type StudentPriorContext,
} from "../diagnosticIrt.js"
import {
  COOLDOWN_MS,
  getTimestampMillis,
  SESSION_TTL_MS,
  signToken,
  TOTAL_STEPS,
  type DiagnosticSessionPayload,
  type SessionKind,
} from "../diagnosticToken.js"
import {
  applyStandardHeaders,
  checkRateLimit,
  getAdminServices,
  getClientIp,
  getHeader,
  isAllowedOrigin,
  type ApiRequest,
  type ApiResponse,
} from "../server.js"

const VALID_YEARS = new Set<IrtYear>(["2nd Year", "3rd Year", "Final Year"])
const VALID_TIERS = new Set<IrtTier>([
  "Service / Mass Recruiter",
  "Product Startup / Engineering",
  "Full-Stack / AI Role",
])
const VALID_LANGS = new Set<DebugLang>(["python", "javascript", "cpp", "java"])
const VALID_KINDS = new Set<SessionKind>(["full", "focus", "axis"])
const VALID_AXES = new Set<IrtAxis>([
  "problemSolving",
  "complexityIntuition",
  "codeTracing",
  "stackCoreCs",
  "liveDebugging",
])
const DEBUG_BY_ID = new Map(SERVER_DEBUG_POOL.map((d) => [d.id, d]))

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

  const rate = checkRateLimit(`diag-start:${getClientIp(req)}`, 30, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many diagnostic starts. Try again shortly." })
    return
  }

  const body = (req.body ?? {}) as {
    btechYear?: string
    targetTier?: string
    language?: string
    sessionKind?: string
    focusAxis?: string
  }
  const btechYear: IrtYear = VALID_YEARS.has(body.btechYear as IrtYear)
    ? (body.btechYear as IrtYear)
    : "3rd Year"
  const targetTier: IrtTier = VALID_TIERS.has(body.targetTier as IrtTier)
    ? (body.targetTier as IrtTier)
    : "Product Startup / Engineering"
  const language: DebugLang = VALID_LANGS.has(body.language as DebugLang)
    ? (body.language as DebugLang)
    : "python"
  const requestedKind: SessionKind = VALID_KINDS.has(body.sessionKind as SessionKind)
    ? (body.sessionKind as SessionKind)
    : "full"
  const requestedAxis: IrtAxis | null = VALID_AXES.has(body.focusAxis as IrtAxis)
    ? (body.focusAxis as IrtAxis)
    : null

  let uid: string | null = null
  let mode: "official" | "practice" = "practice"
  let sessionKind: SessionKind = "full"
  let nextOfficialAt: string | null = null
  let practiceReason: "guest" | "admin_not_configured" | "unverified_email" | "cooldown" | "auth_error" | null =
    "guest"
  let priorCtx: StudentPriorContext | null = null
  let branch: string | undefined

  const admin = getAdminServices()
  const authHeader = getHeader(req, "authorization")
  const bearer = authHeader.match(/^Bearer\s+(.+)$/i)?.[1]

  if (bearer && !admin) {
    practiceReason = "admin_not_configured"
    console.warn("[diagnostic/start] FIREBASE_SERVICE_ACCOUNT_JSON missing — cannot save official attempt.")
  } else if (admin && bearer) {
    try {
      const decoded = await admin.auth.verifyIdToken(bearer)
      if (!decoded.email_verified) {
        practiceReason = "unverified_email"
      } else {
        uid = decoded.uid
        sessionKind = requestedKind

        // Load real student signals in parallel for personalization & cooldown check
        const [diagSnap, userSnap, masterySnap, oaSnap, lcSnap] = await Promise.all([
          admin.db.collection("diagnostic_attempts").where("userId", "==", uid).get(),
          admin.db.collection("users").doc(uid).get().catch(() => null),
          admin.db.collection("topic_mastery").where("userId", "==", uid).limit(200).get().catch(() => null),
          admin.db.collection("oa_submissions").where("userId", "==", uid).limit(200).get().catch(() => null),
          admin.db.collection("leetcode_completions").where("userId", "==", uid).limit(200).get().catch(() => null),
        ])

        let latestOfficialMs = 0
        const attempts = diagSnap.docs.map((doc) => {
          const data = doc.data()
          const ms = getTimestampMillis(data.createdAt)
          if (data.mode !== "practice" && (!data.sessionKind || data.sessionKind === "full")) {
            if (ms > latestOfficialMs) latestOfficialMs = ms
          }
          return {
            mode: typeof data.mode === "string" ? data.mode : undefined,
            sessionKind: typeof data.sessionKind === "string" ? data.sessionKind : undefined,
            theta: typeof data.theta === "number" ? data.theta : undefined,
            overallScore: typeof data.overallScore === "number" ? data.overallScore : undefined,
            problemSolving: typeof data.problemSolving === "number" ? data.problemSolving : undefined,
            complexityIntuition:
              typeof data.complexityIntuition === "number" ? data.complexityIntuition : undefined,
            codeTracing: typeof data.codeTracing === "number" ? data.codeTracing : undefined,
            liveDebugging: typeof data.liveDebugging === "number" ? data.liveDebugging : undefined,
            stackReadiness: typeof data.stackReadiness === "number" ? data.stackReadiness : undefined,
            askedIds: Array.isArray(data.askedIds) ? (data.askedIds as string[]) : undefined,
            debugTaskId: typeof data.debugTaskId === "string" ? data.debugTaskId : undefined,
            createdAtMs: ms,
          }
        })

        const passedProblems = new Set<string>()
        for (const d of oaSnap?.docs ?? []) {
          const s = d.data()
          if (s.status === "passed" && typeof s.problemId === "string") {
            passedProblems.add(s.problemId)
          }
        }
        const userData = userSnap?.exists ? userSnap.data() : undefined
        branch = typeof userData?.branch === "string" ? userData.branch : undefined
        const lcTotal = Math.max(
          Number((userData?.leetcodeStats as { total?: number } | undefined)?.total) || 0,
          lcSnap?.size ?? 0,
        )

        priorCtx = computeStudentPriorContext({
          attempts,
          verifiedTopicCount: masterySnap?.size ?? 0,
          passedProblemCount: passedProblems.size,
          leetcodeSolvedCount: lcTotal,
        })

        if (latestOfficialMs > 0 && Date.now() - latestOfficialMs < COOLDOWN_MS) {
          nextOfficialAt = new Date(latestOfficialMs + COOLDOWN_MS).toISOString()
        }

        if (sessionKind === "full") {
          if (nextOfficialAt) {
            mode = "practice"
            practiceReason = "cooldown"
          } else {
            mode = "official"
            practiceReason = null
          }
        } else {
          // Focus & Axis drills are always unlimited personal practice (never touch TPO score/cooldown)
          mode = "practice"
          practiceReason = null
        }
      }
    } catch (err) {
      practiceReason = "auth_error"
      console.warn("[diagnostic/start] verifyIdToken failed:", err instanceof Error ? err.message : err)
    }
  }

  // Determine focus axes, prior ability, excluded IDs, and step count
  const focusAxes: IrtAxis[] =
    sessionKind === "axis" && requestedAxis
      ? [requestedAxis]
      : sessionKind === "focus"
        ? priorCtx?.weakAxes.slice(0, 2) ?? ["problemSolving", "complexityIntuition"]
        : priorCtx?.weakAxes.slice(0, 2) ?? []

  const objectiveFocusAxes = focusAxes.filter((ax): ax is IrtObjectiveAxis =>
    OBJECTIVE_AXES.includes(ax as IrtObjectiveAxis),
  )
  const priorTheta = priorCtx?.priorTheta ?? 0
  const excludedIds = priorCtx?.excludedIds ?? []
  const skippedRecentCount = priorCtx?.skippedRecentCount ?? 0
  const isDebugOnlyAxis = sessionKind === "axis" && requestedAxis === "liveDebugging"
  const questionCount = sessionKind === "full" ? TOTAL_STEPS : isDebugOnlyAxis ? 1 : 6

  const now = Date.now()
  const sid = randomUUID()

  // Special case: Live Coding single-axis drill jumps straight into an unseen debug challenge
  if (isDebugOnlyAxis) {
    const debugTaskId = selectDebugTaskId(priorTheta, targetTier, excludedIds)
    const debugTask = DEBUG_BY_ID.get(debugTaskId) ?? SERVER_DEBUG_POOL[0]
    const payload: DiagnosticSessionPayload = {
      kind: "diag_session",
      sid,
      uid,
      mode,
      sessionKind,
      focusAxes: ["liveDebugging"],
      questionCount: 1,
      priorTheta,
      excludedIds,
      skippedRecentCount,
      btechYear,
      targetTier,
      language,
      askedIds: [debugTask.id],
      selectedOptions: {},
      responses: [],
      pendingItemId: null,
      debugTaskId: debugTask.id,
      startedAt: now,
      exp: now + SESSION_TTL_MS,
    }
    let sessionToken: string
    try {
      sessionToken = signToken(payload)
    } catch {
      res.status(500).json({ error: "Diagnostic signing secret is not configured." })
      return
    }
    res.status(200).json({
      sessionToken,
      mode,
      sessionKind,
      focusAxes: ["liveDebugging"],
      skippedRecentCount,
      personalizedSignals: priorCtx
        ? {
            priorScore: priorCtx.priorScore,
            solvedProblems: priorCtx.solvedProblems,
            verifiedTopics: priorCtx.verifiedTopics,
            weakAxes: priorCtx.weakAxes,
            branch,
          }
        : undefined,
      practiceReason,
      nextOfficialAt,
      totalSteps: 1,
      stepIndex: 0,
      axisCounts: countAxes([]),
      item: {
        kind: "debug",
        id: debugTask.id,
        axis: "liveDebugging",
        difficulty: debugTask.difficulty,
        title: debugTask.title,
        prompt: debugTask.prompt,
        hint: debugTask.hint,
        functionNames: debugTask.functionNames,
        buggyStarter: debugTask.buggyStarter,
        sampleTestCases: debugTask.testCases.filter((tc) => !tc.hidden),
      },
    })
    return
  }

  const firstItem = selectNextItem(
    SERVER_DIAGNOSTIC_BANK,
    [],
    [],
    targetTier,
    priorTheta,
    Math.random,
    {
      excludedIds,
      focusAxes: objectiveFocusAxes,
      sessionKind,
      priorTheta,
    },
  )
  if (!firstItem) {
    res.status(500).json({ error: "Diagnostic bank unavailable." })
    return
  }

  const payload: DiagnosticSessionPayload = {
    kind: "diag_session",
    sid,
    uid,
    mode,
    sessionKind,
    focusAxes,
    questionCount,
    priorTheta,
    excludedIds,
    skippedRecentCount,
    btechYear,
    targetTier,
    language,
    askedIds: [firstItem.id],
    selectedOptions: {},
    responses: [],
    pendingItemId: firstItem.id,
    debugTaskId: null,
    startedAt: now,
    exp: now + SESSION_TTL_MS,
  }

  let sessionToken: string
  try {
    sessionToken = signToken(payload)
  } catch {
    res.status(500).json({ error: "Diagnostic signing secret is not configured." })
    return
  }

  res.status(200).json({
    sessionToken,
    mode,
    sessionKind,
    focusAxes,
    skippedRecentCount,
    personalizedSignals: priorCtx
      ? {
          priorScore: priorCtx.priorScore,
          solvedProblems: priorCtx.solvedProblems,
          verifiedTopics: priorCtx.verifiedTopics,
          weakAxes: priorCtx.weakAxes,
          branch,
        }
      : undefined,
    practiceReason,
    nextOfficialAt,
    totalSteps: questionCount,
    stepIndex: 0,
    axisCounts: countAxes([]),
    item: {
      kind: "objective",
      id: firstItem.id,
      axis: firstItem.axis,
      format: firstItem.format,
      difficulty: firstItem.difficulty,
      prompt: firstItem.prompt,
      codeSnippet: firstItem.codeSnippet,
      options: firstItem.options,
      trackTag: firstItem.trackTag,
    },
  })
}
