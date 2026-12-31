// POST /api/diagnostic/finish
// Grades the assigned live debugging challenge server-side, computes IRT-lite score ± CI,
// 5-axis skill breakdown, readiness band, weeks ETA, full post-submit Question Review,
// and persists official attempts to Firestore via Admin SDK (or emits signed guest claimToken).

import { randomUUID } from "node:crypto"
import { FieldValue } from "firebase-admin/firestore"
import { gradeDebugSubmissionServer } from "../codeHarness.js"
import { BANK_VERSION, SERVER_DIAGNOSTIC_BANK } from "../diagnosticBank.js"
import { SERVER_DEBUG_POOL, type DebugLang } from "../diagnosticDebugPool.js"
import {
  buildStudyPlan,
  computeReadinessBand,
  computeWeeksEta,
  estimateAxisScores,
  estimateThetaMap,
} from "../diagnosticIrt.js"
import {
  COOLDOWN_MS,
  OBJECTIVE_QUESTION_COUNT,
  signToken,
  verifyToken,
  type DiagnosticClaimPayload,
  type DiagnosticSessionPayload,
} from "../diagnosticToken.js"
import {
  applyStandardHeaders,
  checkRateLimit,
  getAdminServices,
  getClientIp,
  isAllowedOrigin,
  type ApiRequest,
  type ApiResponse,
} from "../server.js"

const BANK_BY_ID = new Map(SERVER_DIAGNOSTIC_BANK.map((i) => [i.id, i]))
const DEBUG_BY_ID = new Map(SERVER_DEBUG_POOL.map((d) => [d.id, d]))
const VALID_LANGS = new Set<DebugLang>(["python", "javascript", "cpp", "java"])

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

  const rate = checkRateLimit(`diag-fin:${getClientIp(req)}`, 20, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many diagnostic finish requests." })
    return
  }

  const body = (req.body ?? {}) as {
    sessionToken?: string
    debugLanguage?: string
    debugCode?: string
    skipDebug?: boolean
  }
  const session = verifyToken<DiagnosticSessionPayload>(body.sessionToken)
  if (!session || session.kind !== "diag_session") {
    res.status(401).json({ error: "Diagnostic session expired or invalid." })
    return
  }
  const sessionKind = session.sessionKind ?? "full"
  const focusAxes = session.focusAxes ?? []
  const totalSteps = session.questionCount ?? (OBJECTIVE_QUESTION_COUNT + 1)
  const includesDebug = Boolean(session.debugTaskId)
  const requiredObjective = includesDebug ? Math.max(0, totalSteps - 1) : totalSteps

  if (session.responses.length < requiredObjective) {
    res.status(409).json({ error: "Complete all questions before finishing." })
    return
  }

  const debugTask = session.debugTaskId
    ? DEBUG_BY_ID.get(session.debugTaskId) ?? SERVER_DEBUG_POOL[0]
    : null
  const debugLanguage: DebugLang = VALID_LANGS.has(body.debugLanguage as DebugLang)
    ? (body.debugLanguage as DebugLang)
    : session.language

  const debugOutcome = !debugTask
    ? { passed: false, passedCount: 0, totalCount: 0, graderStatus: "ok" as const }
    : body.skipDebug
      ? { passed: false, passedCount: 0, totalCount: debugTask.testCases.length, graderStatus: "ok" as const }
      : await gradeDebugSubmissionServer(
          debugLanguage,
          typeof body.debugCode === "string" ? body.debugCode : "",
          debugTask.functionNames[debugLanguage],
          debugTask.testCases,
        )

  const allResponses =
    !debugTask || debugOutcome.graderStatus === "degraded"
      ? session.responses
      : [
          ...session.responses,
          {
            id: debugTask.id,
            axis: "liveDebugging" as const,
            a: debugTask.a,
            b: debugTask.b,
            correct: debugOutcome.passed,
          },
        ]

  const estimate =
    session.priorTheta && session.priorTheta !== 0
      ? estimateThetaMap(allResponses, session.priorTheta * 0.6, 1 / 3.2)
      : estimateThetaMap(allResponses)
  const debugRatio =
    !debugTask || debugOutcome.graderStatus === "degraded"
      ? undefined
      : debugOutcome.totalCount > 0
        ? debugOutcome.passedCount / debugOutcome.totalCount
        : 0
  const axes = estimateAxisScores(allResponses, estimate.theta, debugRatio)
  const readinessBand = computeReadinessBand(estimate.score)
  const estimatedWeeksToReady = computeWeeksEta(
    estimate.score,
    session.targetTier,
    session.btechYear,
  )
  const studyPlan = buildStudyPlan(axes, session.targetTier, session.btechYear)
  const primary = studyPlan[0]
  const elapsedSeconds = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000))

  // Build full post-submit review (answer keys & explanations released ONLY here)
  const reviewItems: Array<{
    id: string
    kind: "objective" | "debug"
    axis: string
    difficulty: "Easy" | "Medium" | "Hard"
    prompt: string
    conceptLabel: string
    correct: boolean
    selectedLabel: string
    correctLabel: string
    explanation: string
    roadmapSlug: string
    stageId: string
    href: string
    rapidGuess: boolean
  }> = session.responses.map((r) => {
    const item = BANK_BY_ID.get(r.id)!
    const picked = session.selectedOptions[r.id]
    const selectedOpt = item.options.find((o) => o.id === picked)?.label ?? "No answer"
    const correctOpt = item.options.find((o) => o.id === item.correctOptionId)?.label ?? ""
    return {
      id: item.id,
      kind: "objective" as const,
      axis: item.axis,
      difficulty: item.difficulty,
      prompt: item.prompt,
      conceptLabel: item.conceptLabel,
      correct: r.correct,
      selectedLabel: selectedOpt,
      correctLabel: correctOpt,
      explanation: item.explanation,
      roadmapSlug: item.roadmapSlug,
      stageId: item.stageId,
      href: `/programs/${item.roadmapSlug}#${item.stageId}`,
      rapidGuess: Boolean(r.rapidGuess),
    }
  })

  if (debugTask) {
    reviewItems.push({
      id: debugTask.id,
      kind: "debug" as const,
      axis: "liveDebugging" as const,
      difficulty: debugTask.difficulty,
      prompt: debugTask.title,
      conceptLabel: debugTask.conceptLabel,
      correct: debugOutcome.passed,
      selectedLabel:
        debugOutcome.graderStatus === "degraded"
          ? "Grader unavailable (excluded from score)"
          : `${debugOutcome.passedCount}/${debugOutcome.totalCount} tests passed (${debugLanguage})`,
      correctLabel: `${debugTask.testCases.length}/${debugTask.testCases.length} tests passed`,
      explanation: debugTask.explanation,
      roadmapSlug: debugTask.roadmapSlug,
      stageId: debugTask.stageId,
      href: `/programs/${debugTask.roadmapSlug}#${debugTask.stageId}`,
      rapidGuess: false,
    })
  }

  let persisted = false
  let nextOfficialAt: string | null = null
  const admin = getAdminServices()
  // Persist ALL authenticated student attempts (official updates TPO; practice/focus/axis stay private to hub history)
  if (session.uid && admin) {
    try {
      const docId = `diag_${randomUUID().replace(/-/g, "").slice(0, 20)}`
      await admin.db.collection("diagnostic_attempts").doc(docId).set({
        userId: session.uid,
        btechYear: session.btechYear,
        targetTier: session.targetTier,
        overallScore: estimate.score,
        ciMargin: estimate.ciMargin,
        theta: estimate.theta,
        se: estimate.se,
        problemSolving: axes.problemSolving,
        complexityIntuition: axes.complexityIntuition,
        codeTracing: axes.codeTracing,
        liveDebugging: axes.liveDebugging,
        implementationSpeed: axes.liveDebugging,
        stackReadiness: axes.stackCoreCs,
        readinessBand,
        estimatedWeeks: estimatedWeeksToReady,
        questionCount: allResponses.length,
        elapsedSeconds,
        mode: session.mode,
        sessionKind,
        focusAxes,
        askedIds: session.askedIds,
        skippedRecentCount: session.skippedRecentCount ?? 0,
        studyPlan,
        reviewItems,
        debugTaskId: debugTask?.id ?? "",
        debugPassed: debugOutcome.passed,
        debugGraderStatus: debugOutcome.graderStatus,
        bankVersion: BANK_VERSION,
        recommendedSlug: primary.programSlug,
        recommendedStageId: primary.stageId,
        createdAt: FieldValue.serverTimestamp(),
      })
      persisted = true
      if (session.mode === "official") {
        nextOfficialAt = new Date(Date.now() + COOLDOWN_MS).toISOString()
      }
    } catch {
      persisted = false
    }
  }

  let claimToken: string | undefined
  if (!session.uid) {
    const claimPayload: DiagnosticClaimPayload = {
      kind: "diag_claim",
      sid: session.sid,
      bankVersion: BANK_VERSION,
      btechYear: session.btechYear,
      targetTier: session.targetTier,
      overallScore: estimate.score,
      ciMargin: estimate.ciMargin,
      theta: estimate.theta,
      se: estimate.se,
      readinessBand,
      estimatedWeeks: estimatedWeeksToReady,
      questionCount: allResponses.length,
      problemSolving: axes.problemSolving,
      complexityIntuition: axes.complexityIntuition,
      codeTracing: axes.codeTracing,
      liveDebugging: axes.liveDebugging,
      stackReadiness: axes.stackCoreCs,
      recommendedSlug: primary.programSlug,
      recommendedStageId: primary.stageId,
      exp: Date.now() + COOLDOWN_MS,
    }
    claimToken = signToken(claimPayload)
  }

  res.status(200).json({
    bankVersion: BANK_VERSION,
    mode: session.mode,
    sessionKind,
    focusAxes,
    skippedRecentCount: session.skippedRecentCount ?? 0,
    persisted,
    nextOfficialAt,
    btechYear: session.btechYear,
    targetTier: session.targetTier,
    overallScore: estimate.score,
    ciMargin: estimate.ciMargin,
    theta: estimate.theta,
    se: estimate.se,
    readinessBand,
    estimatedWeeksToReady,
    questionCount: allResponses.length,
    elapsedSeconds,
    axes,
    recommendedSlug: primary.programSlug,
    recommendedStageId: primary.stageId,
    studyPlan,
    reviewItems,
    debugPassed: debugOutcome.passed,
    debugGraderStatus: debugOutcome.graderStatus,
    debugPassedCount: debugOutcome.passedCount,
    debugTotalCount: debugOutcome.totalCount,
    debugCompileError: debugOutcome.compileError,
    claimToken,
    completedAt: new Date().toISOString(),
  })
}
