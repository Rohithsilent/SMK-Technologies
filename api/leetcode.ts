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

  const { action, username, assignedSlugs } = (req.body ?? {}) as LeetCodeReqBody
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

    const normalizedAssigned = Array.isArray(assignedSlugs)
      ? assignedSlugs
          .slice(0, 100)
          .map((s) => (typeof s === "string" ? extractLeetCodeSlugServer(s) : ""))
          .filter(Boolean)
      : []
    const recentSlugSet = new Set(recentAc.map((sub) => extractLeetCodeSlugServer(sub.titleSlug)))
    const matchedSlugs = normalizedAssigned.filter((slug) => recentSlugSet.has(slug))

    if (action === "verify-handle") {
      // Authoritative token read strictly from server-side Firestore profile
      const serverToken = String(
        userData.leetcodeVerificationCode || makeLeetCodeVerificationCodeServer(decoded.uid),
      ).trim()
      const aboutMe = matchedUser.profile?.aboutMe ?? ""
      const verified = Boolean(serverToken) && aboutMe.includes(serverToken)

      if (verified) {
        await userRef.update({
          leetcodeUsername: matchedUser.username.slice(0, 40),
          leetcodeVerified: true,
          leetcodeVerificationCode: serverToken,
          leetcodeStats: { ...stats, lastSyncedAt: new Date().toISOString() },
          updatedAt: FieldValue.serverTimestamp(),
        })
      }

      res.status(200).json({
        verified,
        username: matchedUser.username,
        stats,
        recentAc,
        matchedSlugs: verified ? matchedSlugs : [],
        message: verified
          ? `Verified @${matchedUser.username} via profile bio.`
          : `Token "${serverToken}" was not found in your LeetCode Summary/About Me bio yet. Save your profile on LeetCode and retry.`,
      })
      return
    }

    // Persist verified stats & matched assignments server-side
    await userRef.update({
      leetcodeStats: { ...stats, lastSyncedAt: new Date().toISOString() },
      updatedAt: FieldValue.serverTimestamp(),
    })

    if (matchedSlugs.length > 0) {
      const assignSnap = await db.collection("leetcode_assignments").limit(200).get()
      const collegeId = String(userData.collegeId || "").slice(0, 128)
      const batch = db.batch()
      let writeCount = 0
      for (const d of assignSnap.docs) {
        const aData = d.data()
        const aCohort = String(aData.cohortId || "")
        if (aCohort && aCohort !== String(userData.cohortId || "")) continue
        const slug = extractLeetCodeSlugServer(String(aData.slug || ""))
        if (!slug || !recentSlugSet.has(slug)) continue
        const compId = `${decoded.uid}_${d.id}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128)
        batch.set(
          db.collection("leetcode_completions").doc(compId),
          {
            userId: decoded.uid,
            collegeId,
            assignmentId: d.id,
            slug,
            verifiedVia: "leetcode_graphql",
            leetcodeHandle: matchedUser.username.slice(0, 40),
            completedAt: FieldValue.serverTimestamp(),
          },
          { merge: true },
        )
        writeCount += 1
      }
      if (writeCount > 0) {
        await batch.commit()
      }
    }

    res.status(200).json({
      verified: true,
      username: matchedUser.username,
      stats,
      recentAc,
      matchedSlugs,
    })
  } catch (err) {
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "LeetCode request timed out. Please retry shortly."
        : "Failed connecting to LeetCode GraphQL."
    res.status(502).json({ error: message })
  }
}
