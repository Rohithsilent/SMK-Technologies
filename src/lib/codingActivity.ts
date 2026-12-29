export interface CodingActivityStats {
  dailyActivity: Record<string, number>
  totalSubmissions: number
  activeDays: number
  currentStreak: number
  longestStreak: number
  solvedProblemIds: Set<string>
  attemptedProblemIds: Set<string>
  solvedByDifficulty: { easy: number; medium: number; hard: number }
  totalByDifficulty: { easy: number; medium: number; hard: number }
  lastStatusByProblem: Record<string, "passed" | "partial" | "failed">
}

export interface SubmissionLike {
  problemId: string
  status: "passed" | "partial" | "failed"
  submittedAt?: unknown
}

export interface ProblemDifficultyLike {
  id: string
  difficulty: "Easy" | "Medium" | "Hard"
}

export function toIsoDayKey(ts: unknown): string | null {
  if (!ts) return null
  let date: Date | null = null
  if (ts instanceof Date) {
    date = ts
  } else if (typeof ts === "number" && Number.isFinite(ts)) {
    date = new Date(ts)
  } else if (typeof ts === "string") {
    const parsed = Date.parse(ts)
    if (Number.isFinite(parsed)) date = new Date(parsed)
  } else if (typeof ts === "object") {
    if ("toDate" in ts && typeof (ts as { toDate: () => Date }).toDate === "function") {
      date = (ts as { toDate: () => Date }).toDate()
    } else if (
      "toMillis" in ts &&
      typeof (ts as { toMillis: () => number }).toMillis === "function"
    ) {
      date = new Date((ts as { toMillis: () => number }).toMillis())
    } else if ("seconds" in ts && typeof (ts as { seconds: number }).seconds === "number") {
      date = new Date((ts as { seconds: number }).seconds * 1000)
    }
  }
  if (!date || Number.isNaN(date.getTime())) return null
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, "0")
  const d = String(date.getUTCDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function getSubmissionMillis(ts: unknown): number {
  if (!ts) return 0
  if (ts instanceof Date) return ts.getTime()
  if (typeof ts === "number" && Number.isFinite(ts)) return ts
  if (typeof ts === "string") return Date.parse(ts) || 0
  if (typeof ts === "object") {
    if ("toMillis" in ts && typeof (ts as { toMillis: () => number }).toMillis === "function") {
      return (ts as { toMillis: () => number }).toMillis()
    }
    if ("seconds" in ts && typeof (ts as { seconds: number }).seconds === "number") {
      return (ts as { seconds: number }).seconds * 1000
    }
  }
  return 0
}

function addUtcDays(isoDay: string, deltaDays: number): string {
  const [y, m, d] = isoDay.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`
}

export function computeStreaksFromActivity(
  dailyActivity: Record<string, number>,
  referenceDay?: string,
): { activeDays: number; currentStreak: number; longestStreak: number } {
  const today = referenceDay ?? toIsoDayKey(new Date())!
  const activeDates = Object.keys(dailyActivity)
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && (dailyActivity[k] ?? 0) > 0)
    .sort()

  const activeDays = activeDates.length
  if (activeDays === 0) return { activeDays: 0, currentStreak: 0, longestStreak: 0 }

  let longestStreak = 1
  let run = 1
  for (let i = 1; i < activeDates.length; i++) {
    if (addUtcDays(activeDates[i - 1], 1) === activeDates[i]) {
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

export function computeCodingActivity(
  submissions: SubmissionLike[],
  problems: ProblemDifficultyLike[],
  referenceDay?: string,
): CodingActivityStats {
  const today = referenceDay ?? toIsoDayKey(new Date())!
  const windowStart = addUtcDays(today, -364)

  const totalByDifficulty = { easy: 0, medium: 0, hard: 0 }
  const diffById = new Map<string, "Easy" | "Medium" | "Hard">()
  for (const p of problems) {
    diffById.set(p.id, p.difficulty)
    if (p.difficulty === "Easy") totalByDifficulty.easy += 1
    else if (p.difficulty === "Medium") totalByDifficulty.medium += 1
    else totalByDifficulty.hard += 1
  }

  const dailyActivity: Record<string, number> = {}
  const solvedProblemIds = new Set<string>()
  const attemptedProblemIds = new Set<string>()
  const lastStatusByProblem: Record<string, "passed" | "partial" | "failed"> = {}

  const sorted = [...submissions].sort(
    (a, b) => getSubmissionMillis(a.submittedAt) - getSubmissionMillis(b.submittedAt),
  )

  for (const sub of sorted) {
    attemptedProblemIds.add(sub.problemId)
    lastStatusByProblem[sub.problemId] = sub.status
    if (sub.status === "passed") {
      solvedProblemIds.add(sub.problemId)
    }
    const dayKey = toIsoDayKey(sub.submittedAt)
    if (dayKey && dayKey >= windowStart && dayKey <= today) {
      dailyActivity[dayKey] = (dailyActivity[dayKey] ?? 0) + 1
    }
  }

  const solvedByDifficulty = { easy: 0, medium: 0, hard: 0 }
  for (const pid of solvedProblemIds) {
    const diff = diffById.get(pid)
    if (diff === "Easy") solvedByDifficulty.easy += 1
    else if (diff === "Medium") solvedByDifficulty.medium += 1
    else if (diff === "Hard") solvedByDifficulty.hard += 1
  }

  const { activeDays, currentStreak, longestStreak } = computeStreaksFromActivity(
    dailyActivity,
    today,
  )

  return {
    dailyActivity,
    totalSubmissions: submissions.length,
    activeDays,
    currentStreak,
    longestStreak,
    solvedProblemIds,
    attemptedProblemIds,
    solvedByDifficulty,
    totalByDifficulty,
    lastStatusByProblem,
  }
}

export interface HeatmapCell {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
  inWindow: boolean
}

export interface HeatmapWeek {
  monthLabel?: string
  cells: HeatmapCell[]
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function countToLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0
  if (count === 1) return 1
  if (count <= 3) return 2
  if (count <= 6) return 3
  return 4
}

export function buildHeatmapWeeks(
  dailyActivity: Record<string, number>,
  referenceDay?: string,
): HeatmapWeek[] {
  const todayStr = referenceDay ?? toIsoDayKey(new Date())!
  const [ty, tm, td] = todayStr.split("-").map(Number)
  const today = new Date(Date.UTC(ty, tm - 1, td))
  const windowStart = new Date(Date.UTC(ty, tm - 1, td - 364))

  // Align grid start to Sunday of the week containing windowStart
  const gridStart = new Date(windowStart)
  gridStart.setUTCDate(gridStart.getUTCDate() - gridStart.getUTCDay())

  const weeks: HeatmapWeek[] = []
  let prevMonth = -1
  const cursor = new Date(gridStart)

  while (cursor <= today || weeks.length < 53) {
    const cells: HeatmapCell[] = []
    let monthLabel: string | undefined
    for (let dow = 0; dow < 7; dow++) {
      const iso = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}-${String(cursor.getUTCDate()).padStart(2, "0")}`
      const inWindow = cursor >= windowStart && cursor <= today
      const count = inWindow ? Math.max(0, Number(dailyActivity[iso]) || 0) : 0
      if (dow === 0 && inWindow) {
        const m = cursor.getUTCMonth()
        if (m !== prevMonth) {
          monthLabel = MONTH_NAMES[m]
          prevMonth = m
        }
      }
      cells.push({ date: iso, count, level: countToLevel(count), inWindow })
      cursor.setUTCDate(cursor.getUTCDate() + 1)
    }
    weeks.push({ monthLabel, cells })
    if (cursor > today && weeks.length >= 52) break
  }

  return weeks
}
