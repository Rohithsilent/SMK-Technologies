// POST /api/diagnostic/claim
// Persists a verified anonymous diagnostic run after sign-in using its HMAC-signed claimToken.
// Admin-SDK-only write; enforces 24h official retake cooldown and prevents forged scores.

import { FieldValue } from "firebase-admin/firestore"
import {
  COOLDOWN_MS,
  getTimestampMillis,
  verifyToken,
  type DiagnosticClaimPayload,
} from "../_lib/diagnosticToken.js"
import {
  applyStandardHeaders,
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  requireVerifiedAuth,
  type ApiRequest,
  type ApiResponse,
} from "../_lib/server.js"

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
  const rate = checkRateLimit(`diag-claim:${decoded.uid}:${getClientIp(req)}`, 10, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many claim attempts." })
    return
  }

  const body = (req.body ?? {}) as { claimToken?: string }
  const claim = verifyToken<DiagnosticClaimPayload>(body.claimToken)
  if (!claim || claim.kind !== "diag_claim") {
    res.status(400).json({ error: "Invalid or expired diagnostic claim token." })
    return
  }

  const docId = `diag_claim_${claim.sid.replace(/[^a-zA-Z0-9]/g, "").slice(0, 24)}`
  const existing = await db.collection("diagnostic_attempts").doc(docId).get()
  if (existing.exists) {
    res.status(200).json({ ok: true, persisted: true, alreadyClaimed: true })
    return
  }

  const priorSnap = await db
    .collection("diagnostic_attempts")
    .where("userId", "==", decoded.uid)
    .get()
  let latestMs = 0
  for (const d of priorSnap.docs) {
    const data = d.data()
    if (data.mode === "practice") continue
    const ms = getTimestampMillis(data.createdAt)
    if (ms > latestMs) latestMs = ms
  }
  if (latestMs > 0 && Date.now() - latestMs < COOLDOWN_MS) {
    res.status(200).json({
      ok: true,
      persisted: false,
      reason: "cooldown",
      nextOfficialAt: new Date(latestMs + COOLDOWN_MS).toISOString(),
    })
    return
  }

  await db.collection("diagnostic_attempts").doc(docId).set({
    userId: decoded.uid,
    btechYear: claim.btechYear,
    targetTier: claim.targetTier,
    overallScore: claim.overallScore,
    ciMargin: claim.ciMargin,
    theta: claim.theta,
    se: claim.se,
    problemSolving: claim.problemSolving,
    complexityIntuition: claim.complexityIntuition,
    codeTracing: claim.codeTracing,
    liveDebugging: claim.liveDebugging,
    implementationSpeed: claim.liveDebugging,
    stackReadiness: claim.stackReadiness,
    readinessBand: claim.readinessBand,
    estimatedWeeks: claim.estimatedWeeks,
    questionCount: claim.questionCount,
    mode: "official",
    bankVersion: claim.bankVersion,
    recommendedSlug: claim.recommendedSlug,
    recommendedStageId: claim.recommendedStageId,
    createdAt: FieldValue.serverTimestamp(),
  })

  res.status(200).json({
    ok: true,
    persisted: true,
    nextOfficialAt: new Date(Date.now() + COOLDOWN_MS).toISOString(),
  })
}
