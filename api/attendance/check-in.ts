// Vercel Serverless Function: Server-authoritative batch session attendance check-in.
// Validates cohort membership, active window, check-in code (timing-safe), and blocks
// overwriting a mentor-marked 'absent' record.

import { FieldValue } from "firebase-admin/firestore"
import {
  applyStandardHeaders,
  checkRateLimit,
  constantTimeEquals,
  getClientIp,
  isAllowedOrigin,
  isValidDocId,
  requireVerifiedAuth,
  type ApiRequest,
  type ApiResponse,
} from "../_lib/server.js"

interface CheckInBody {
  sessionId?: string
  code?: string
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
  const rate = checkRateLimit(`checkin:${decoded.uid}:${getClientIp(req)}`, 10, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many check-in attempts. Wait a minute and try again." })
    return
  }

  const { sessionId, code } = (req.body ?? {}) as CheckInBody
  const cleanCode = typeof code === "string" ? code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "") : ""
  if (!isValidDocId(sessionId) || cleanCode.length < 4 || cleanCode.length > 16) {
    res.status(400).json({ error: "Invalid session or check-in code." })
    return
  }

  try {
    const [userSnap, sessionSnap, secretSnap] = await Promise.all([
      db.collection("users").doc(decoded.uid).get(),
      db.collection("batch_sessions").doc(sessionId).get(),
      db.collection("batch_session_secrets").doc(sessionId).get(),
    ])

    if (!userSnap.exists) {
      res.status(404).json({ error: "Student profile not found." })
      return
    }
    if (!sessionSnap.exists) {
      res.status(404).json({ error: "Session not found." })
      return
    }

    const userData = userSnap.data() ?? {}
    const sessionData = sessionSnap.data() ?? {}

    if (!sessionData.active) {
      res.status(409).json({ error: "Check-in window for this session is closed." })
      return
    }
    if (
      String(userData.collegeId || "") !== String(sessionData.collegeId || "") ||
      String(userData.cohortId || "") !== String(sessionData.cohortId || "")
    ) {
      res.status(403).json({ error: "You are not enrolled in this session's cohort." })
      return
    }

    const expectedCode = String(
      secretSnap.exists ? secretSnap.data()?.checkInCode : sessionData.checkInCode || "",
    )
      .trim()
      .toUpperCase()

    if (!expectedCode || !constantTimeEquals(cleanCode, expectedCode)) {
      res.status(403).json({ error: "Incorrect check-in code. Verify with your mentor on screen." })
      return
    }

    const attId = `${sessionId}_${decoded.uid}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128)
    const attRef = db.collection("session_attendance").doc(attId)
    const existingAtt = await attRef.get()
    if (existingAtt.exists && existingAtt.data()?.status === "absent") {
      res.status(409).json({
        error: "Attendance was marked absent by a mentor. Contact your mentor to appeal.",
      })
      return
    }

    await attRef.set({
      sessionId,
      cohortId: String(sessionData.cohortId),
      collegeId: String(sessionData.collegeId),
      userId: decoded.uid,
      studentName: String(userData.fullName || "SMK Student").slice(0, 100),
      status: "present",
      recordedAt: FieldValue.serverTimestamp(),
    })

    res.status(200).json({
      ok: true,
      message: `Attendance marked Present for ${String(sessionData.title || "session")}.`,
    })
  } catch {
    res.status(500).json({ error: "Could not record attendance right now." })
  }
}
