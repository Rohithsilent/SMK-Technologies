// Vercel Serverless Function: Returns the current 20-second rotating attendance code
// for an active batch session without exposing its HMAC secret to the browser.

import { FieldValue } from "firebase-admin/firestore"
import {
  currentRotationStep,
  deriveRotatingCode,
  generateTotpSecret,
} from "../_lib/attendanceToken.js"
import {
  applyStandardHeaders,
  BOOTSTRAP_ADMIN_EMAIL,
  isAllowedOrigin,
  isValidDocId,
  requireVerifiedAuth,
  type ApiRequest,
  type ApiResponse,
} from "../_lib/server.js"

interface RotatingCodeBody {
  sessionId?: string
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
  const { sessionId } = (req.body ?? {}) as RotatingCodeBody
  if (!isValidDocId(sessionId)) {
    res.status(400).json({ error: "Invalid session ID." })
    return
  }

  try {
    const isBootstrap = decoded.email === BOOTSTRAP_ADMIN_EMAIL
    const [adminSnap, userSnap, sessionSnap, secretSnap, attendanceSnap] = await Promise.all([
      isBootstrap ? Promise.resolve(null) : db.collection("admins").doc(decoded.uid).get(),
      db.collection("users").doc(decoded.uid).get(),
      db.collection("batch_sessions").doc(sessionId).get(),
      db.collection("batch_session_secrets").doc(sessionId).get(),
      db
        .collection("session_attendance")
        .where("sessionId", "==", sessionId)
        .where("status", "==", "present")
        .get(),
    ])

    const role = String(userSnap.data()?.role || "")
    const allowed = isBootstrap || Boolean(adminSnap?.exists) || role === "mentor" || role === "admin"
    if (!allowed) {
      res.status(403).json({ error: "Mentor or Admin access required." })
      return
    }

    if (!sessionSnap.exists) {
      res.status(404).json({ error: "Session not found." })
      return
    }
    const sessionData = sessionSnap.data() ?? {}
    if (!sessionData.active) {
      res.status(409).json({ error: "Check-in window for this session is closed." })
      return
    }

    let totpSecret = typeof secretSnap.data()?.totpSecret === "string"
      ? String(secretSnap.data()?.totpSecret)
      : ""

    if (!totpSecret || totpSecret.length < 16) {
      // Lazily upgrade older static-code sessions to rotating HMAC secrets.
      totpSecret = generateTotpSecret()
      await db.collection("batch_session_secrets").doc(sessionId).set(
        {
          checkInCode: String(secretSnap.data()?.checkInCode || "SMKROT"),
          totpSecret,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      )
    }

    const nowMs = Date.now()
    const { step, expiresAtMs } = currentRotationStep(nowMs)
    const code = deriveRotatingCode(totpSecret, step)

    res.status(200).json({
      ok: true,
      code,
      step,
      expiresAtMs,
      serverNowMs: nowMs,
      presentCount: attendanceSnap.size,
    })
  } catch {
    res.status(500).json({ error: "Could not generate rotating check-in code." })
  }
}
