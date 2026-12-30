// Vercel Serverless Function: Server-side cohort invite code redemption.
// Prevents students from enumerating all colleges' active cohorts & invite codes.

import { FieldValue } from "firebase-admin/firestore"
import {
  applyStandardHeaders,
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  requireVerifiedAuth,
  type ApiRequest,
  type ApiResponse,
} from "../_lib/server.js"

interface RedeemBody {
  inviteCode?: string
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
  const rate = checkRateLimit(`redeem:${decoded.uid}:${getClientIp(req)}`, 10, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many invite code attempts. Wait a minute and retry." })
    return
  }

  const raw = (req.body as RedeemBody | undefined)?.inviteCode
  const cleanCode = typeof raw === "string" ? raw.trim().toUpperCase() : ""
  if (!/^[A-Z0-9-]{4,32}$/.test(cleanCode)) {
    res.status(400).json({ error: "Enter a valid invite code (e.g. SMK-CSE-2026)." })
    return
  }

  try {
    const snap = await db
      .collection("cohorts")
      .where("active", "==", true)
      .where("inviteCode", "==", cleanCode)
      .limit(1)
      .get()

    if (snap.empty) {
      res.status(404).json({
        error: `Invite code "${cleanCode}" was not found among active campus cohorts.`,
      })
      return
    }

    const cohortDoc = snap.docs[0]
    const cData = cohortDoc.data() ?? {}
    const collegeId = String(cData.collegeId || "")
    const cohortId = cohortDoc.id
    const btechYear = String(cData.targetYear || "3rd Year")
    const collegeName = String(cData.collegeName || "Partner College")
    const cohortName = String(cData.name || "Campus Cohort")

    await db.collection("users").doc(decoded.uid).update({
      collegeId,
      cohortId,
      inviteCode: cleanCode,
      btechYear,
      updatedAt: FieldValue.serverTimestamp(),
    })

    res.status(200).json({
      ok: true,
      collegeId,
      cohortId,
      inviteCode: cleanCode,
      btechYear,
      collegeName,
      cohortName,
      message: `Linked to ${collegeName} — ${cohortName}.`,
    })
  } catch {
    res.status(500).json({ error: "Could not redeem invite code right now." })
  }
}
