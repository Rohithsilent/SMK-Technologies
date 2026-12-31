// Vercel Serverless Function: Authoritative recalculation of public_transcripts & cohort_telemetry.
// Aggregates strictly from persisted Firestore records via Admin SDK (zero client-trusted metrics).

import { FieldValue } from "firebase-admin/firestore"
import { PROBLEM_DIFFICULTY } from "../_lib/problemMeta.js"
import {
  applyStandardHeaders,
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  requireVerifiedAuth,
  type ApiRequest,
  type ApiResponse,
} from "../_lib/server.js"

function toUtcDayKey(ts: unknown): string | null {
  let d: Date | null = null
  if (ts && typeof ts === "object" && "toDate" in ts && typeof (ts as { toDate: () => Date }).toDate === "function") {
    d = (ts as { toDate: () => Date }).toDate()
  } else if (ts && typeof ts === "object" && "toMillis" in ts && typeof (ts as { toMillis: () => number }).toMillis === "function") {
    d = new Date((ts as { toMillis: () => number }).toMillis())
  }
  if (!d || Number.isNaN(d.getTime())) return null
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
}

function addUtcDays(isoDay: string, delta: number): string {
  const [y, m, d] = isoDay.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + delta))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`
}

function computeActivitySummary(dailyActivity: Record<string, number>, today: string) {
  const dates = Object.keys(dailyActivity)
    .filter((k) => dailyActivity[k] > 0)
    .sort()
  const activeDays = dates.length
  if (activeDays === 0) return { activeDays: 0, currentStreak: 0, longestStreak: 0 }
  let longestStreak = 1
  let run = 1
  for (let i = 1; i < dates.length; i++) {
    if (addUtcDays(dates[i - 1], 1) === dates[i]) {
      run += 1
      if (run > longestStreak) longestStreak = run
    } else {
      run = 1
    }
  }
  let currentStreak = 0
  let cursor = dailyActivity[today] > 0 ? today : addUtcDays(today, -1)
  while ((dailyActivity[cursor] ?? 0) > 0) {
    currentStreak += 1
    cursor = addUtcDays(cursor, -1)
  }
  return { activeDays, currentStreak, longestStreak }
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
  const rate = checkRateLimit(`sync:${decoded.uid}:${getClientIp(req)}`, 20, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Sync rate limit reached. Try again shortly." })
    return
  }

  try {
    const uid = decoded.uid
    const userSnap = await db.collection("users").doc(uid).get()
    if (!userSnap.exists) {
      res.status(404).json({ error: "User profile not found." })
      return
    }
    const profile = userSnap.data() ?? {}
    const handle = String(profile.handle || "")
    const fullName = String(profile.fullName || "SMK Learner").slice(0, 100)
    if (!handle || !fullName) {
      res.status(400).json({ error: "Profile handle or name is missing." })
      return
    }

    const [
      diagSnap,
      masterySnap,
      oaSubSnap,
      projSnap,
      lcCompSnap,
      attSnap,
      sessionsSnap,
    ] = await Promise.all([
      db.collection("diagnostic_attempts").where("userId", "==", uid).get(),
      db.collection("topic_mastery").where("userId", "==", uid).get(),
      db.collection("oa_submissions").where("userId", "==", uid).get(),
      db.collection("project_submissions").where("userId", "==", uid).get(),
      db.collection("leetcode_completions").where("userId", "==", uid).get(),
      db.collection("session_attendance").where("userId", "==", uid).get(),
      profile.cohortId
        ? db.collection("batch_sessions").where("cohortId", "==", String(profile.cohortId)).get()
        : Promise.resolve(null),
    ])

    // Latest OFFICIAL full diagnostic by createdAt timestamp (excludes personal practice & targeted drills)
    const diagDocs = diagSnap.docs
      .map((d) => d.data())
      .filter((d) => d.mode !== "practice" && (!d.sessionKind || d.sessionKind === "full"))
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0
        const tb = b.createdAt?.toMillis?.() ?? 0
        return tb - ta
      })
    const latestDiag = diagDocs[0]

    // Deduplicated passed OA problem IDs + 365-day activity heatmap (no raw code / zero PII)
    const todayIso = toUtcDayKey({ toDate: () => new Date() })!
    const windowStartIso = addUtcDays(todayIso, -364)
    const dailyActivity: Record<string, number> = {}
    const passedProblemIds = new Set<string>()
    let oaBestRatio = 0
    for (const d of oaSubSnap.docs) {
      const s = d.data()
      if (s.status === "passed" && typeof s.problemId === "string") {
        passedProblemIds.add(s.problemId)
      }
      const total = Number(s.totalCount) || 0
      const passed = Number(s.passedCount) || 0
      if (total > 0) {
        oaBestRatio = Math.max(oaBestRatio, (passed / total) * 100)
      }
      const dayKey = toUtcDayKey(s.submittedAt)
      if (dayKey && dayKey >= windowStartIso && dayKey <= todayIso) {
        dailyActivity[dayKey] = (dailyActivity[dayKey] ?? 0) + 1
      }
    }

    let solvedEasy = 0
    let solvedMedium = 0
    let solvedHard = 0
    for (const pid of passedProblemIds) {
      const diff = PROBLEM_DIFFICULTY[pid]
      if (diff === "Easy") solvedEasy += 1
      else if (diff === "Medium") solvedMedium += 1
      else if (diff === "Hard") solvedHard += 1
    }
    const { activeDays, currentStreak, longestStreak } = computeActivitySummary(
      dailyActivity,
      todayIso,
    )
    const totalSubmissions = Math.min(100000, oaSubSnap.size)

    const projects = projSnap.docs.map((d) => d.data())
    const verifiedProjectsCount = projects.filter((p) => p.status === "verified").length
    const capstoneStatus =
      verifiedProjectsCount > 0
        ? "Verified"
        : projects.some((p) => p.status === "pending")
          ? "Pending Review"
          : projects.some((p) => p.status === "changes_requested")
            ? "Changes Requested"
            : "None"

    const uniqueLcCompleted = new Set(
      lcCompSnap.docs.map((d) => String(d.data().assignmentId || d.id)),
    ).size
    const statsTotal = profile.leetcodeVerified ? Number(profile.leetcodeStats?.total) || 0 : 0
    const leetcodeSolvedCount = Math.min(5000, Math.max(0, Math.max(statsTotal, uniqueLcCompleted)))

    const presentIds = new Set(
      attSnap.docs
        .filter((d) => d.data().status === "present")
        .map((d) => String(d.data().sessionId || "")),
    )
    const sessionIds = sessionsSnap ? sessionsSnap.docs.map((d) => d.id) : []
    const attendancePct =
      sessionIds.length > 0
        ? Math.min(
            100,
            Math.round((sessionIds.filter((id) => presentIds.has(id)).length / sessionIds.length) * 100),
          )
        : 0

    const diagnosticOverall = Math.min(100, Math.max(0, Math.round(Number(latestDiag?.overallScore) || 0)))
    const verifiedTopicsCount = Math.min(500, masterySnap.size)
    const oaPassedCount = Math.min(200, passedProblemIds.size)
    const roundedOaBest = Math.min(100, Math.max(0, Math.round(oaBestRatio)))

    const batch = db.batch()
    batch.set(db.collection("public_transcripts").doc(handle), {
      userId: uid,
      handle,
      displayName: fullName,
      btechYear: String(profile.btechYear || "3rd Year"),
      targetTier: String(latestDiag?.targetTier || "Product Startup / Engineering").slice(0, 80),
      verifiedTopicsCount,
      oaPassedCount,
      oaBestRatio: roundedOaBest,
      diagnosticOverall,
      verifiedProjectsCount: Math.min(50, verifiedProjectsCount),
      leetcodeSolvedCount,
      dailyActivity,
      solvedEasy: Math.min(500, solvedEasy),
      solvedMedium: Math.min(500, solvedMedium),
      solvedHard: Math.min(500, solvedHard),
      totalSubmissions,
      activeDays: Math.min(370, activeDays),
      currentStreak: Math.min(370, currentStreak),
      longestStreak: Math.min(370, longestStreak),
      updatedAt: FieldValue.serverTimestamp(),
    })

    const collegeId = String(profile.collegeId || "").slice(0, 128)
    if (collegeId) {
      batch.set(db.collection("cohort_telemetry").doc(uid), {
        userId: uid,
        collegeId,
        cohortId: String(profile.cohortId || "").slice(0, 128),
        displayName: fullName,
        handle,
        rollNo: String(profile.rollNo || "").slice(0, 40),
        branch: String(profile.branch || "OTHER"),
        btechYear: String(profile.btechYear || "3rd Year"),
        diagnosticScore: diagnosticOverall,
        ...(typeof latestDiag?.ciMargin === "number"
          ? { diagnosticCiMargin: Math.min(50, Math.max(0, Math.round(latestDiag.ciMargin))) }
          : {}),
        ...(typeof latestDiag?.readinessBand === "string"
          ? { diagnosticBand: latestDiag.readinessBand.slice(0, 40) }
          : {}),
        ...(typeof latestDiag?.estimatedWeeks === "number"
          ? { diagnosticWeeksEta: Math.min(52, Math.max(0, Math.round(latestDiag.estimatedWeeks))) }
          : {}),
        verifiedTopicsCount,
        oaPassedCount,
        oaBestRatio: roundedOaBest,
        attendancePct,
        leetcodeSolvedCount,
        capstoneStatus,
        updatedAt: FieldValue.serverTimestamp(),
      })
    }

    await batch.commit()
    res.status(200).json({ ok: true, handle, attendancePct, oaPassedCount, verifiedTopicsCount })
  } catch {
    res.status(500).json({ error: "Failed to synchronize transcript summary." })
  }
}
