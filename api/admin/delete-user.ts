import type { DocumentReference } from "firebase-admin/firestore"
import {
  applyStandardHeaders,
  BOOTSTRAP_ADMIN_EMAIL,
  checkRateLimit,
  constantTimeEquals,
  getAdminServices,
  getClientIp,
  isAllowedOrigin,
  isValidDocId,
  requireVerifiedAuth,
  type ApiRequest,
  type ApiResponse,
} from "../_lib/server.js"

const USER_OWNED_COLLECTIONS = [
  "diagnostic_attempts",
  "topic_mastery",
  "oa_submissions",
  "project_submissions",
  "lesson_progress",
  "leetcode_completions",
  "session_attendance",
  "topic_doubts",
] as const

async function deleteRefsInBatches(
  db: NonNullable<ReturnType<typeof getAdminServices>>["db"],
  refs: DocumentReference[],
): Promise<number> {
  let deleted = 0
  const CHUNK_SIZE = 400
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const chunk = refs.slice(i, i + CHUNK_SIZE)
    const batch = db.batch()
    for (const ref of chunk) {
      batch.delete(ref)
    }
    await batch.commit()
    deleted += chunk.length
  }
  return deleted
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  applyStandardHeaders(res)

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST")
    res.status(405).json({ error: "Method not allowed." })
    return
  }

  if (!isAllowedOrigin(req)) {
    res.status(403).json({ error: "Origin not allowed." })
    return
  }

  const rl = checkRateLimit(`admin-delete-user:${getClientIp(req)}`, 20, 60_000)
  if (!rl.allowed) {
    res.setHeader("Retry-After", String(rl.retryAfterSec))
    res.status(429).json({ error: "Too many delete requests. Wait a moment and retry." })
    return
  }

  const verified = await requireVerifiedAuth(req, res, { requireEmailVerified: true })
  if (!verified) return

  const callerEmail = verified.decoded.email || ""
  if (!constantTimeEquals(callerEmail.toLowerCase(), BOOTSTRAP_ADMIN_EMAIL.toLowerCase())) {
    res.status(403).json({
      error: "Only the verified bootstrap administrator can delete accounts.",
      code: "forbidden",
    })
    return
  }

  const admin = getAdminServices()
  if (!admin) {
    res.status(503).json({
      error: "Server admin credentials are not configured.",
      code: "admin_not_configured",
    })
    return
  }

  const rawBody = (req.body && typeof req.body === "object" ? req.body : {}) as {
    targetUid?: unknown
  }
  const targetUid = typeof rawBody.targetUid === "string" ? rawBody.targetUid.trim() : ""

  if (!isValidDocId(targetUid)) {
    res.status(400).json({ error: "Invalid target user ID." })
    return
  }

  if (targetUid === verified.decoded.uid) {
    res.status(400).json({ error: "You cannot delete your own administrator account." })
    return
  }

  const { auth, db } = admin

  // 1. Delete from Firebase Authentication (ignore already-deleted / orphaned users)
  let authDeleted = false
  try {
    await auth.deleteUser(targetUid)
    authDeleted = true
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err ? String((err as { code?: unknown }).code) : ""
    if (code === "auth/user-not-found") {
      authDeleted = false
    } else {
      res.status(500).json({
        error: "Could not delete user from Firebase Authentication.",
        code: "auth_delete_failed",
      })
      return
    }
  }

  // 2. Collect all Firestore docs linked to this UID
  try {
    const refsToDelete: DocumentReference[] = [
      db.collection("users").doc(targetUid),
      db.collection("cohort_telemetry").doc(targetUid),
      db.collection("admins").doc(targetUid),
    ]

    const userSnap = await db.collection("users").doc(targetUid).get()
    if (userSnap.exists) {
      const handle = String(userSnap.data()?.handle || "").trim().toLowerCase()
      if (handle && isValidDocId(handle)) {
        const transcriptRef = db.collection("public_transcripts").doc(handle)
        const transcriptSnap = await transcriptRef.get()
        if (transcriptSnap.exists) {
          const owner = String(
            transcriptSnap.data()?.userId || transcriptSnap.data()?.uid || "",
          )
          if (!owner || owner === targetUid) {
            refsToDelete.push(transcriptRef)
          }
        }
      }
    }

    let firestoreDeletedCount = await deleteRefsInBatches(db, refsToDelete)

    for (const colName of USER_OWNED_COLLECTIONS) {
      const BATCH_LIMIT = 300
      const MAX_PAGES = 50
      for (let page = 0; page < MAX_PAGES; page++) {
        const snap = await db
          .collection(colName)
          .where("userId", "==", targetUid)
          .limit(BATCH_LIMIT)
          .get()
        if (snap.empty) break
        firestoreDeletedCount += await deleteRefsInBatches(
          db,
          snap.docs.map((docSnap) => docSnap.ref),
        )
        if (snap.size < BATCH_LIMIT) break
      }
    }

    res.status(200).json({
      ok: true,
      targetUid,
      authDeleted,
      firestoreDeletedCount,
    })
  } catch {
    res.status(500).json({
      error: "Auth account processed, but Firestore cleanup failed. Retry deletion to finish cleanup.",
      code: "firestore_cleanup_failed",
      authDeleted,
    })
  }
}
