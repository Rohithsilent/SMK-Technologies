// POST /api/diagnostic/answer
// Verifies signed session token, grades the current objective item server-side,
// updates IRT ability estimate, and selects the next highest-information item or debug task.

import { SERVER_DIAGNOSTIC_BANK } from "../_lib/diagnosticBank.js"
import { SERVER_DEBUG_POOL } from "../_lib/diagnosticDebugPool.js"
import {
  countAxes,
  estimateThetaMap,
  selectDebugTaskId,
  selectNextItem,
} from "../_lib/diagnosticIrt.js"
import {
  OBJECTIVE_QUESTION_COUNT,
  signToken,
  TOTAL_STEPS,
  verifyToken,
  type DiagnosticSessionPayload,
} from "../_lib/diagnosticToken.js"
import {
  applyStandardHeaders,
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  type ApiRequest,
  type ApiResponse,
} from "../_lib/server.js"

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
  const axisCounts = countAxes(nextResponses)
  const estimate = estimateThetaMap(nextResponses)

  if (nextResponses.length < OBJECTIVE_QUESTION_COUNT) {
    const nextItem = selectNextItem(
      SERVER_DIAGNOSTIC_BANK,
      session.askedIds,
      nextResponses,
      session.targetTier,
      estimate.theta,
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
      totalSteps: TOTAL_STEPS,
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

  // Transition to Step 12: Live Debugging challenge chosen by theta & targetTier
  const debugTaskId = selectDebugTaskId(estimate.theta, session.targetTier)
  const debugTask = DEBUG_BY_ID.get(debugTaskId) ?? SERVER_DEBUG_POOL[0]
  const updated: DiagnosticSessionPayload = {
    ...session,
    selectedOptions: nextSelectedOptions,
    responses: nextResponses,
    pendingItemId: null,
    debugTaskId: debugTask.id,
  }

  res.status(200).json({
    sessionToken: signToken(updated),
    stepIndex: OBJECTIVE_QUESTION_COUNT,
    totalSteps: TOTAL_STEPS,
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
