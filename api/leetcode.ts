// Vercel Serverless Function: Authenticated LeetCode GraphQL proxy.
// Reads the authoritative bio verification code from Firestore (Admin SDK), persists verified
// handle state + stats + matched completions server-side, and enforces rate limiting.

import { FieldValue } from "firebase-admin/firestore"
import {
  applyStandardHeaders,
  checkRateLimit,
  extractLeetCodeSlugServer,
  fetchWithTimeout,
  getClientIp,
  isAllowedOrigin,
  makeLeetCodeVerificationCodeServer,
  requireVerifiedAuth,
  type ApiRequest,
  type ApiResponse,
} from "./_lib/server.js"

interface LeetCodeReqBody {
  action?: "verify-handle" | "sync-progress"
  username?: string
  assignedSlugs?: string[]
}

const LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql"

const PROFILE_AND_RECENT_QUERY = `
  query smkUserSync($username: String!, $limit: Int!) {
    matchedUser(username: $username) {
      username
      profile {
        aboutMe
        realName
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
    }
    recentAcSubmissionList(username: $username, limit: $limit) {
      id
      title
      titleSlug
      timestamp
    }
  }
`

interface AcSubmissionRow {
  id: string
  title: string
  titleSlug: string
  timestamp: string
}

interface LeetCodeGraphQlResponse {
  data?: {
    matchedUser?: {
      username: string
      profile?: {
        aboutMe?: string | null
        realName?: string | null
      } | null
      submitStatsGlobal?: {
        acSubmissionNum?: { difficulty: string; count: number }[]
      } | null
    } | null
    recentAcSubmissionList?: AcSubmissionRow[] | null
  }
  errors?: { message: string }[]
}

function parseSolvedStats(
  rows?: { difficulty: string; count: number }[] | null,
): { easy: number; medium: number; hard: number; total: number } {
  const stats = { easy: 0, medium: 0, hard: 0, total: 0 }
  if (!Array.isArray(rows)) return stats
  for (const row of rows) {
    const diff = row.difficulty?.toLowerCase()
    if (diff === "easy") stats.easy = row.count ?? 0
    else if (diff === "medium") stats.medium = row.count ?? 0
    else if (diff === "hard") stats.hard = row.count ?? 0
    else if (diff === "all") stats.total = row.count ?? 0
  }
  if (stats.total === 0) {
    stats.total = stats.easy + stats.medium + stats.hard
  }
  return stats
}

const SYNC_COOLDOWN_MS = 30_000

async function writeMatchedCompletions(params: {
  db: FirebaseFirestore.Firestore
  uid: string
  collegeId: string
  cohortId: string
  leetcodeHandle: string
  recentSlugSet: Set<string>
}): Promise<string[]> {
  const { db, uid, collegeId, cohortId, leetcodeHandle, recentSlugSet } = params
  if (recentSlugSet.size === 0) return []
  const matched: string[] = []
  const PAGE_SIZE = 200
  const MAX_PAGES = 10
  let lastDoc: FirebaseFirestore.QueryDocumentSnapshot | null = null

  for (let page = 0; page < MAX_PAGES; page++) {
    let q = db.collection("leetcode_assignments").limit(PAGE_SIZE)
    if (lastDoc) q = q.startAfter(lastDoc)
    const assignSnap = await q.get()
    if (assignSnap.empty) break

    const batch = db.batch()
    let pendingWrites = 0
    for (const d of assignSnap.docs) {
      const aData = d.data()
      const aCohort = String(aData.cohortId || "").trim()
      if (aCohort && aCohort !== "all-cohorts" && aCohort !== cohortId) continue
      const slug = extractLeetCodeSlugServer(String(aData.slug || ""))
      if (!slug || !recentSlugSet.has(slug)) continue
      const compId = `${uid}_${d.id}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128)
      batch.set(
        db.collection("leetcode_completions").doc(compId),
        {
          userId: uid,
          collegeId: collegeId.slice(0, 128),
          assignmentId: d.id,
          slug,
          verifiedVia: "leetcode_graphql",
          leetcodeHandle: leetcodeHandle.slice(0, 40),
          completedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      )
      pendingWrites += 1
      if (!matched.includes(slug)) matched.push(slug)
    }
    if (pendingWrites > 0) {
      await batch.commit()
    }
    if (assignSnap.size < PAGE_SIZE) break
    lastDoc = assignSnap.docs[assignSnap.docs.length - 1]
  }
  return matched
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
  const rate = checkRateLimit(`lc:${decoded.uid}:${getClientIp(req)}`, 15, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many LeetCode sync requests. Please wait a minute." })
    return
  }

  const { action, username } = (req.body ?? {}) as LeetCodeReqBody
  if (action !== "verify-handle" && action !== "sync-progress") {
    res.status(400).json({ error: "Unsupported LeetCode sync action." })
    return
  }

  const userRef = db.collection("users").doc(decoded.uid)
  const userSnap = await userRef.get()
  if (!userSnap.exists) {
    res.status(404).json({ error: "User profile not found." })
    return
  }
  const userData = userSnap.data() ?? {}

  const cleanUsername =
    action === "sync-progress"
      ? String(userData.leetcodeUsername || "").trim()
      : typeof username === "string"
        ? username.trim()
        : ""

  if (action === "sync-progress" && !userData.leetcodeVerified) {
    res.status(400).json({ error: "Verify your LeetCode handle first before syncing progress." })
    return
  }

  if (action === "sync-progress") {
    const lastIso =
      typeof userData.leetcodeStats?.lastSyncedAt === "string"
        ? userData.leetcodeStats.lastSyncedAt
        : ""
    const lastMs = lastIso ? Date.parse(lastIso) : 0
    if (Number.isFinite(lastMs) && lastMs > 0) {
      const elapsed = Date.now() - lastMs
      if (elapsed < SYNC_COOLDOWN_MS) {
        const retryAfterSec = Math.max(1, Math.ceil((SYNC_COOLDOWN_MS - elapsed) / 1000))
        res.setHeader("Retry-After", String(retryAfterSec))
        res.status(429).json({
          error: `Recently synced. Wait ${retryAfterSec}s before syncing again.`,
          retryAfterSec,
        })
        return
      }
    }
  }

  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(cleanUsername)) {
    res.status(400).json({ error: "Enter a valid LeetCode username (letters, numbers, _ or -)." })
    return
  }

  try {
    const resp = await fetchWithTimeout(
      LEETCODE_GRAPHQL_URL,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Referer: "https://leetcode.com",
          "User-Agent": "SMK-TechVora-LMS/1.0",
        },
        body: JSON.stringify({
          query: PROFILE_AND_RECENT_QUERY,
          variables: { username: cleanUsername, limit: 20 },
        }),
      },
      9000,
    )

    if (!resp.ok) {
      res.status(502).json({ error: `LeetCode returned HTTP ${resp.status}. Please try again shortly.` })
      return
    }

    const contentType = resp.headers.get("content-type") || ""
    if (!contentType.includes("application/json")) {
      res.status(502).json({ error: "LeetCode returned an unexpected response." })
      return
    }

    const payload = (await resp.json()) as LeetCodeGraphQlResponse
    const matchedUser = payload.data?.matchedUser
    if (!matchedUser) {
      res.status(404).json({
        error: `LeetCode user "${cleanUsername}" was not found or profile is unavailable.`,
      })
      return
    }

    const stats = parseSolvedStats(matchedUser.submitStatsGlobal?.acSubmissionNum)
    const recentAc = Array.isArray(payload.data?.recentAcSubmissionList)
      ? payload.data.recentAcSubmissionList
      : []

    const recentSlugSet = new Set(recentAc.map((sub) => extractLeetCodeSlugServer(sub.titleSlug)))
    const lastSyncedAt = new Date().toISOString()
    const collegeId = String(userData.collegeId || "")
    const cohortId = String(userData.cohortId || "")

    if (action === "verify-handle") {
      // Authoritative token read strictly from server-side Firestore profile
      const serverToken = String(
        userData.leetcodeVerificationCode || makeLeetCodeVerificationCodeServer(decoded.uid),
      ).trim()
      const aboutMe = matchedUser.profile?.aboutMe ?? ""
      const verified = Boolean(serverToken) && aboutMe.includes(serverToken)
      let matchedSlugs: string[] = []

      if (verified) {
        await userRef.update({
          leetcodeUsername: matchedUser.username.slice(0, 40),
          leetcodeVerified: true,
          leetcodeVerificationCode: serverToken,
          leetcodeStats: { ...stats, lastSyncedAt },
          updatedAt: FieldValue.serverTimestamp(),
        })
        // Immediately match & persist completions on first verification (no extra click needed)
        matchedSlugs = await writeMatchedCompletions({
          db,
          uid: decoded.uid,
          collegeId,
          cohortId,
          leetcodeHandle: matchedUser.username,
          recentSlugSet,
        })
      }

      res.status(200).json({
        verified,
        username: matchedUser.username,
        stats,
        recentAc,
        matchedSlugs,
        matchedCount: matchedSlugs.length,
        lastSyncedAt: verified ? lastSyncedAt : undefined,
        message: verified
          ? matchedSlugs.length > 0
            ? `Verified @${matchedUser.username} and marked ${matchedSlugs.length} assigned problem(s) complete.`
            : `Verified @${matchedUser.username} via profile bio.`
          : `Token "${serverToken}" was not found in your LeetCode Summary/About Me bio yet. Save your profile on LeetCode and retry.`,
      })
      return
    }

    // Persist verified stats & matched assignments server-side
    await userRef.update({
      leetcodeStats: { ...stats, lastSyncedAt },
      updatedAt: FieldValue.serverTimestamp(),
    })

    const matchedSlugs = await writeMatchedCompletions({
      db,
      uid: decoded.uid,
      collegeId,
      cohortId,
      leetcodeHandle: matchedUser.username,
      recentSlugSet,
    })

    res.status(200).json({
      verified: true,
      username: matchedUser.username,
      stats,
      recentAc,
      matchedSlugs,
      matchedCount: matchedSlugs.length,
      lastSyncedAt,
    })
  } catch (err) {
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "LeetCode request timed out. Please retry shortly."
        : "Failed connecting to LeetCode GraphQL."
    res.status(502).json({ error: message })
  }
}
