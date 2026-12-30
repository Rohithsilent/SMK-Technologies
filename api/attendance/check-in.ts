// Vercel Serverless Function: Server-authoritative batch session attendance check-in.
// Validates cohort membership, active window, 20s rotating TOTP/HMAC code (with ±1 step grace),
// enforces 1-device-per-session lock, and blocks overwriting a mentor-marked 'absent' record.

import { FieldValue } from "firebase-admin/firestore"
import { hashDeviceToken, verifyRotatingCode } from "../_lib/attendanceToken.js"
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
  deviceId?: string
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
  const rate = checkRateLimit(`checkin:${decoded.uid}:${getClientIp(req)}`, 12, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many check-in attempts. Wait a minute and try again." })
    return
  }

  const { sessionId, code, deviceId } = (req.body ?? {}) as CheckInBody
  const cleanCode = typeof code === "string" ? code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "") : ""
  const cleanDeviceId = typeof deviceId === "string" ? deviceId.trim().slice(0, 128) : ""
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

    const totpSecret = typeof secretSnap.data()?.totpSecret === "string"
      ? String(secretSnap.data()?.totpSecret)
      : ""

    if (totpSecret && totpSecret.length >= 16) {
      if (!verifyRotatingCode(totpSecret, cleanCode)) {
        res.status(403).json({
          error: "Code expired or incorrect. Scan the live QR or enter the current code on screen.",
        })
        return
      }
    } else {
      const expectedCode = String(
        secretSnap.exists ? secretSnap.data()?.checkInCode : sessionData.checkInCode || "",
      )
        .trim()
        .toUpperCase()
      if (!expectedCode || !constantTimeEquals(cleanCode, expectedCode)) {
        res.status(403).json({ error: "Incorrect check-in code. Verify with your mentor on screen." })
        return
      }
    }

    const attId = `${sessionId}_${decoded.uid}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128)
    const attRef = db.collection("session_attendance").doc(attId)
    const lockId = cleanDeviceId ? hashDeviceToken(sessionId, cleanDeviceId) : ""
    const lockRef = lockId ? db.collection("session_devices").doc(lockId) : null

    const txResult = await db.runTransaction(async (tx) => {
      const [existingAtt, existingLock] = await Promise.all([
        tx.get(attRef),
        lockRef ? tx.get(lockRef) : Promise.resolve(null),
      ])

      if (existingAtt.exists && existingAtt.data()?.status === "absent") {
        return {
          status: 409 as const,
          error: "Attendance was marked absent by a mentor. Contact your mentor to appeal.",
        }
      }

      if (existingLock?.exists && existingLock.data()?.userId !== decoded.uid) {
        return {
          status: 409 as const,
          error: "This device already checked in another student for this session.",
        }
      }

      if (lockRef && !existingLock?.exists) {
        tx.set(lockRef, {
          sessionId,
          userId: decoded.uid,
          recordedAt: FieldValue.serverTimestamp(),
        })
      }

      tx.set(attRef, {
        sessionId,
        cohortId: String(sessionData.cohortId),
        collegeId: String(sessionData.collegeId),
        userId: decoded.uid,
        studentName: String(userData.fullName || "SMK Student").slice(0, 100),
        status: "present",
        source: "qr_code",
        recordedAt: FieldValue.serverTimestamp(),
      })

      return { status: 200 as const, error: "" }
    })

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error })
      return
    }

    res.status(200).json({
      ok: true,
      message: `Attendance marked Present for ${String(sessionData.title || "session")}.`,
    })
  } catch {
    res.status(500).json({ error: "Could not record attendance right now." })
  }
}
