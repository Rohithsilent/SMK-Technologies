// POST /api/diagnostic/answer
// Verifies signed session token, grades the current objective item server-side,
// updates IRT ability estimate, and selects the next highest-information item or debug task.

import { SERVER_DIAGNOSTIC_BANK } from "../diagnosticBank.js"
import { SERVER_DEBUG_POOL } from "../diagnosticDebugPool.js"
import {
  countAxes,
  estimateThetaMap,
  OBJECTIVE_AXES,
  selectDebugTaskId,
  selectNextItem,
  type IrtObjectiveAxis,
} from "../diagnosticIrt.js"
import {
  OBJECTIVE_QUESTION_COUNT,
  signToken,
  TOTAL_STEPS,
  verifyToken,
  type DiagnosticSessionPayload,
} from "../diagnosticToken.js"
import {
  applyStandardHeaders,
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  type ApiRequest,
  type ApiResponse,
} from "../server.js"

const BANK_BY_ID = new Map(SERVER_DIAGNOSTIC_BANK.map((item) => [item.id, item]))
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

  const rate = checkRateLimit(`diag-ans:${getClientIp(req)}`, 120, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many submissions. Slow down slightly." })
    return
  }

  const body = (req.body ?? {}) as {
    sessionToken?: string
    itemId?: string
    optionId?: string
    elapsedMs?: number
  }
  const session = verifyToken<DiagnosticSessionPayload>(body.sessionToken)
  if (!session || session.kind !== "diag_session") {
    res.status(401).json({ error: "Diagnostic session expired or invalid." })
    return
  }
  if (!session.pendingItemId || session.pendingItemId !== body.itemId) {
    res.status(409).json({ error: "Unexpected question step. Please reload the diagnostic." })
    return
  }
  if (typeof body.optionId !== "string" || !["a", "b", "c", "d"].includes(body.optionId)) {
    res.status(400).json({ error: "Select a valid option." })
    return
  }

  const currentItem = BANK_BY_ID.get(session.pendingItemId)
  if (!currentItem) {
    res.status(400).json({ error: "Unknown question item." })
    return
  }

  const elapsedMs = Math.max(0, Math.min(600_000, Number(body.elapsedMs) || 0))
  const rapidGuess = elapsedMs > 0 && elapsedMs < 3500
  const correct = body.optionId === currentItem.correctOptionId

  const nextResponses = [
    ...session.responses,
    {
      id: currentItem.id,
      axis: currentItem.axis,
      a: currentItem.a,
      b: currentItem.b,
      correct,
      elapsedMs,
      rapidGuess,
    },
  ]
  const nextSelectedOptions = {
    ...session.selectedOptions,
    [currentItem.id]: body.optionId,
  }
  const sessionKind = session.sessionKind ?? "full"
  const focusAxes = session.focusAxes ?? []
  const objectiveFocusAxes = focusAxes.filter((ax): ax is IrtObjectiveAxis =>
    OBJECTIVE_AXES.includes(ax as IrtObjectiveAxis),
  )
  const totalSteps = session.questionCount ?? TOTAL_STEPS
  const includesDebug = sessionKind === "full" || (sessionKind === "focus" && focusAxes.includes("liveDebugging"))
  const objectiveTarget = includesDebug ? Math.max(1, totalSteps - 1) : totalSteps
  const priorTheta = session.priorTheta ?? 0
  const excludedIds = session.excludedIds ?? []

  const axisCounts = countAxes(nextResponses)
  const estimate =
    priorTheta !== 0
      ? estimateThetaMap(nextResponses, priorTheta, 1 / 3.2)
      : estimateThetaMap(nextResponses)

  if (nextResponses.length < objectiveTarget) {
    const nextItem = selectNextItem(
      SERVER_DIAGNOSTIC_BANK,
      session.askedIds,
      nextResponses,
      session.targetTier,
      estimate.theta,
      Math.random,
      {
        excludedIds,
        focusAxes: objectiveFocusAxes,
        sessionKind,
        priorTheta,
      },
    )
    if (!nextItem) {
      res.status(500).json({ error: "Could not select next diagnostic item." })
      return
    }
    const updated: DiagnosticSessionPayload = {
      ...session,
      askedIds: [...session.askedIds, nextItem.id],
      selectedOptions: nextSelectedOptions,
      responses: nextResponses,
      pendingItemId: nextItem.id,
    }
    res.status(200).json({
      sessionToken: signToken(updated),
      stepIndex: nextResponses.length,
      totalSteps,
      axisCounts,
      item: {
        kind: "objective",
        id: nextItem.id,
        axis: nextItem.axis,
        format: nextItem.format,
        difficulty: nextItem.difficulty,
        prompt: nextItem.prompt,
        codeSnippet: nextItem.codeSnippet,
        options: nextItem.options,
        trackTag: nextItem.trackTag,
      },
    })
    return
  }

  // Objective-only short drills finish directly after the last objective item
  if (!includesDebug) {
    const updated: DiagnosticSessionPayload = {
      ...session,
      selectedOptions: nextSelectedOptions,
      responses: nextResponses,
      pendingItemId: null,
      debugTaskId: null,
    }
    res.status(200).json({
      sessionToken: signToken(updated),
      stepIndex: nextResponses.length,
      totalSteps,
      axisCounts,
      readyToFinish: true,
      item: {
        kind: "objective",
        id: currentItem.id,
        axis: currentItem.axis,
        format: currentItem.format,
        difficulty: currentItem.difficulty,
        prompt: currentItem.prompt,
        codeSnippet: currentItem.codeSnippet,
        options: currentItem.options,
        trackTag: currentItem.trackTag,
      },
    })
    return
  }

  // Transition to final Live Debugging challenge chosen by theta, tier & excluded recent tasks
  const debugTaskId = selectDebugTaskId(estimate.theta, session.targetTier, excludedIds)
  const debugTask = DEBUG_BY_ID.get(debugTaskId) ?? SERVER_DEBUG_POOL[0]
  const updated: DiagnosticSessionPayload = {
    ...session,
    askedIds: [...session.askedIds, debugTask.id],
    selectedOptions: nextSelectedOptions,
    responses: nextResponses,
    pendingItemId: null,
    debugTaskId: debugTask.id,
  }

  res.status(200).json({
    sessionToken: signToken(updated),
    stepIndex: objectiveTarget,
    totalSteps,
    axisCounts,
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
}
