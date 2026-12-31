import type {
  DiagnosticAxesScores,
  DiagnosticAxis,
  DiagnosticSessionKind,
  ProgramSlug,
} from "./diagnosticTypes"
import type { PersistedDiagnostic } from "@/types/lms"

export interface DiagnosticAxisMeta {
  key: DiagnosticAxis
  label: string
  shortLabel: string
  hint: string
  patterns: string[]
  programSlug: ProgramSlug
  stageId: string
}

export const DIAGNOSTIC_AXIS_META: DiagnosticAxisMeta[] = [
  {
    key: "problemSolving",
    label: "Problem Solving",
    shortLabel: "Patterns",
    hint: "Hashing, two pointers, binary search & DP patterns",
    patterns: ["array", "hash", "prefix", "binary search", "two pointer", "dp", "dynamic", "greedy", "tree", "graph"],
    programSlug: "dsa",
    stageId: "dsa-s3",
  },
  {
    key: "complexityIntuition",
    label: "Big-O & Complexity",
    shortLabel: "Big-O",
    hint: "Time/space bounds and TLE limit intuition",
    patterns: ["complexity", "sort", "binary search", "heap", "merge", "array"],
    programSlug: "dsa",
    stageId: "dsa-s1",
  },
  {
    key: "codeTracing",
    label: "Code Tracing",
    shortLabel: "Tracing",
    hint: "Dry-running loops, recursion, pointers & edge cases",
    patterns: ["sliding window", "recursion", "linked list", "string", "pointer", "matrix", "stack"],
    programSlug: "dsa",
    stageId: "dsa-s2",
  },
  {
    key: "liveDebugging",
    label: "Live Debugging",
    shortLabel: "Debug",
    hint: "Fixing real coding bugs & edge cases in the editor",
    patterns: ["hash", "stack", "binary search", "sliding window", "string", "array"],
    programSlug: "dsa",
    stageId: "dsa-s2",
  },
  {
    key: "stackCoreCs",
    label: "Stack & Core CS",
    shortLabel: "Stack/CS",
    hint: "Collections, SQL, OS, HTTP, React & ML basics",
    patterns: ["hash", "map", "set", "sql", "queue", "stack", "design", "trie"],
    programSlug: "python",
    stageId: "py-s3",
  },
]

const AXIS_META_MAP = new Map<DiagnosticAxis, DiagnosticAxisMeta>(
  DIAGNOSTIC_AXIS_META.map((m) => [m.key, m]),
)

export function getAxisMeta(axis: DiagnosticAxis): DiagnosticAxisMeta {
  return AXIS_META_MAP.get(axis) ?? DIAGNOSTIC_AXIS_META[0]
}

export function getDiagnosticTimestampMs(d: Pick<PersistedDiagnostic, "createdAt">): number {
  const ts = d.createdAt as unknown
  if (!ts) return 0
  if (typeof (ts as { toMillis?: () => number }).toMillis === "function") {
    return (ts as { toMillis: () => number }).toMillis()
  }
  if (typeof (ts as { seconds?: number }).seconds === "number") {
    return (ts as { seconds: number }).seconds * 1000
  }
  if (ts instanceof Date) return ts.getTime()
  if (typeof ts === "string") {
    const parsed = Date.parse(ts)
    return Number.isFinite(parsed) ? parsed : 0
  }
  if (typeof ts === "number" && Number.isFinite(ts)) return ts
  return 0
}

export function sortDiagnosticsDesc(list: PersistedDiagnostic[]): PersistedDiagnostic[] {
  return [...list].sort((a, b) => {
    const diff = getDiagnosticTimestampMs(b) - getDiagnosticTimestampMs(a)
    if (diff !== 0) return diff
    return b.id.localeCompare(a.id)
  })
}

export function isOfficialDiagnostic(
  d: Pick<PersistedDiagnostic, "mode" | "sessionKind">,
): boolean {
  const kind: DiagnosticSessionKind = d.sessionKind ?? "full"
  return d.mode !== "practice" && kind === "full"
}

export function getDiagnosticKindLabel(
  d: Pick<PersistedDiagnostic, "mode" | "sessionKind" | "focusAxes">,
): string {
  const kind: DiagnosticSessionKind = d.sessionKind ?? "full"
  if (kind === "focus") return "Focus Drill"
  if (kind === "axis") {
    const ax = d.focusAxes?.[0]
    return ax ? `${getAxisMeta(ax).shortLabel} Drill` : "Topic Drill"
  }
  return d.mode === "practice" ? "Check-In (Practice)" : "Official Check-In"
}

export function getDiagnosticAxisScore(
  d: Pick<
    PersistedDiagnostic,
    | "overallScore"
    | "problemSolving"
    | "complexityIntuition"
    | "codeTracing"
    | "liveDebugging"
    | "implementationSpeed"
    | "stackReadiness"
  >,
  axis: DiagnosticAxis,
): number {
  switch (axis) {
    case "problemSolving":
      return Math.round(d.problemSolving ?? d.overallScore ?? 0)
    case "complexityIntuition":
      return Math.round(d.complexityIntuition ?? d.overallScore ?? 0)
    case "codeTracing":
      return Math.round(d.codeTracing ?? d.problemSolving ?? d.overallScore ?? 0)
    case "liveDebugging":
      return Math.round(d.liveDebugging ?? d.implementationSpeed ?? d.overallScore ?? 0)
    case "stackCoreCs":
      return Math.round(d.stackReadiness ?? d.overallScore ?? 0)
  }
}

export function getDiagnosticAxesObject(
  d: Pick<
    PersistedDiagnostic,
    | "overallScore"
    | "problemSolving"
    | "complexityIntuition"
    | "codeTracing"
    | "liveDebugging"
    | "implementationSpeed"
    | "stackReadiness"
  >,
): DiagnosticAxesScores {
  return {
    problemSolving: getDiagnosticAxisScore(d, "problemSolving"),
    complexityIntuition: getDiagnosticAxisScore(d, "complexityIntuition"),
    codeTracing: getDiagnosticAxisScore(d, "codeTracing"),
    liveDebugging: getDiagnosticAxisScore(d, "liveDebugging"),
    stackCoreCs: getDiagnosticAxisScore(d, "stackCoreCs"),
  }
}

export function getWeakAxesFromDiagnostic(
  d: PersistedDiagnostic | null,
  count = 2,
): DiagnosticAxis[] {
  if (!d) return ["problemSolving", "complexityIntuition"].slice(0, count) as DiagnosticAxis[]
  const axes = getDiagnosticAxesObject(d)
  const ordered = (DIAGNOSTIC_AXIS_META.map((m) => m.key) as DiagnosticAxis[]).sort(
    (a, b) => axes[a] - axes[b],
  )
  return ordered.slice(0, Math.max(1, count))
}

export interface DiagnosticTrendPoint {
  id: string
  score: number
  timestampMs: number
  label: string
  fullDate: string
  isOfficial: boolean
  kindLabel: string
  sessionKind: DiagnosticSessionKind
}

export function buildScoreTrendPoints(
  diagnostics: PersistedDiagnostic[],
  maxPoints = 16,
): DiagnosticTrendPoint[] {
  const chronological = [...sortDiagnosticsDesc(diagnostics)].reverse()
  const sliced = chronological.slice(Math.max(0, chronological.length - maxPoints))
  return sliced.map((d, idx) => {
    const ms = getDiagnosticTimestampMs(d)
    const dt = ms > 0 ? new Date(ms) : null
    const shortDate = dt
      ? dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : `#${idx + 1}`
    const fullDate = dt
      ? dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
      : `Attempt ${idx + 1}`
    return {
      id: d.id,
      score: Math.round(d.overallScore ?? 0),
      timestampMs: ms,
      label: shortDate,
      fullDate,
      isOfficial: isOfficialDiagnostic(d),
      kindLabel: getDiagnosticKindLabel(d),
      sessionKind: d.sessionKind ?? "full",
    }
  })
}

export function computeAxisDeltas(
  latest: PersistedDiagnostic | null,
  previous: PersistedDiagnostic | null,
): Record<DiagnosticAxis, number | null> {
  const out: Record<DiagnosticAxis, number | null> = {
    problemSolving: null,
    complexityIntuition: null,
    codeTracing: null,
    liveDebugging: null,
    stackCoreCs: null,
  }
  if (!latest || !previous) return out
  const cur = getDiagnosticAxesObject(latest)
  const prev = getDiagnosticAxesObject(previous)
  for (const meta of DIAGNOSTIC_AXIS_META) {
    out[meta.key] = cur[meta.key] - prev[meta.key]
  }
  return out
}

export function computeNextOfficialCooldownIso(
  latestOfficial: PersistedDiagnostic | null,
  cooldownMs = 24 * 60 * 60 * 1000,
): string | null {
  if (!latestOfficial) return null
  const ms = getDiagnosticTimestampMs(latestOfficial)
  if (!ms) return null
  const next = ms + cooldownMs
  return next > Date.now() ? new Date(next).toISOString() : null
}

export function formatShortDate(ms: number): string {
  if (!ms) return "Just now"
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export interface SmartProblemLike {
  id: string
  title: string
  pattern?: string
  difficulty?: string
  roadmapSlug?: string
  roadmapStageId?: string
}

export interface SmartLessonLike {
  id: string
  title: string
  programSlug: string
  stageId: string
}

export interface SmartProgramLike {
  slug: string
  shortName: string
  stages: Array<{
    id: string
    title: string
    topics: Array<{ id: string }>
  }>
}

export interface SmartActionLink {
  id: string
  kind: "problem" | "lesson" | "stage"
  axis: DiagnosticAxis
  title: string
  meta: string
  badge: string
  href: string
}

/**
 * Generates personalized next-step links filtered strictly to UNSOLVED Coding Tests,
 * UNCOMPLETED Lessons, and UNVERIFIED Roadmap stages aligned to the student's weak axes.
 */
export function buildSmartActionLinks(input: {
  latest: PersistedDiagnostic | null
  passedProblemIds: Set<string>
  problems: SmartProblemLike[]
  completedLessonIds: Set<string>
  lessons: SmartLessonLike[]
  verifiedTopicIds: Set<string>
  programs: SmartProgramLike[]
  maxPerKind?: number
}): {
  problems: SmartActionLink[]
  lessons: SmartActionLink[]
  stages: SmartActionLink[]
  all: SmartActionLink[]
} {
  const maxPerKind = input.maxPerKind ?? 2
  const weakAxes = getWeakAxesFromDiagnostic(input.latest, 3)

  const unsolvedProblems = input.problems.filter((p) => !input.passedProblemIds.has(p.id))
  const pickedProblemIds = new Set<string>()
  const problems: SmartActionLink[] = []

  // Prefer problems matching the student's weakest axes (Easy/Medium first)
  const diffRank = (d?: string) => (d === "Easy" ? 0 : d === "Medium" ? 1 : 2)
  for (const axis of weakAxes) {
    if (problems.length >= maxPerKind) break
    const meta = getAxisMeta(axis)
    const match = unsolvedProblems
      .filter((p) => {
        if (pickedProblemIds.has(p.id)) return false
        const hay = `${p.pattern ?? ""} ${p.title}`.toLowerCase()
        return meta.patterns.some((kw) => hay.includes(kw))
      })
      .sort((a, b) => diffRank(a.difficulty) - diffRank(b.difficulty))[0]
    if (match) {
      pickedProblemIds.add(match.id)
      problems.push({
        id: `prob-${match.id}`,
        kind: "problem",
        axis,
        title: match.title,
        meta: `${match.difficulty ?? "Practice"} · ${match.pattern ?? meta.shortLabel}`,
        badge: meta.shortLabel,
        href: `/portal/assessments/${encodeURIComponent(match.id)}`,
      })
    }
  }
  for (const p of unsolvedProblems) {
    if (problems.length >= maxPerKind) break
    if (pickedProblemIds.has(p.id)) continue
    pickedProblemIds.add(p.id)
    problems.push({
      id: `prob-${p.id}`,
      kind: "problem",
      axis: weakAxes[0],
      title: p.title,
      meta: `${p.difficulty ?? "Practice"} · ${p.pattern ?? "Coding Test"}`,
      badge: "Coding Test",
      href: `/portal/assessments/${encodeURIComponent(p.id)}`,
    })
  }

  // Uncompleted lessons matched by weak-axis program/stage
  const pendingLessons = input.lessons.filter((l) => !input.completedLessonIds.has(l.id))
  const pickedLessonIds = new Set<string>()
  const lessons: SmartActionLink[] = []
  for (const axis of weakAxes) {
    if (lessons.length >= maxPerKind) break
    const meta = getAxisMeta(axis)
    const match =
      pendingLessons.find(
        (l) => !pickedLessonIds.has(l.id) && l.stageId === meta.stageId,
      ) ??
      pendingLessons.find(
        (l) => !pickedLessonIds.has(l.id) && l.programSlug === meta.programSlug,
      )
    if (match) {
      pickedLessonIds.add(match.id)
      lessons.push({
        id: `lesson-${match.id}`,
        kind: "lesson",
        axis,
        title: match.title,
        meta: `${match.programSlug} · Uncompleted lesson`,
        badge: meta.shortLabel,
        href: `/portal/learn?lesson=${encodeURIComponent(match.id)}`,
      })
    }
  }
  for (const l of pendingLessons) {
    if (lessons.length >= maxPerKind) break
    if (pickedLessonIds.has(l.id)) continue
    pickedLessonIds.add(l.id)
    lessons.push({
      id: `lesson-${l.id}`,
      kind: "lesson",
      axis: weakAxes[0],
      title: l.title,
      meta: `${l.programSlug} · Uncompleted lesson`,
      badge: "Lesson",
      href: `/portal/learn?lesson=${encodeURIComponent(l.id)}`,
    })
  }

  // Unverified roadmap stages matched by weak-axis stage
  const unverifiedStages: Array<{
    programSlug: string
    programShort: string
    stageId: string
    title: string
    remaining: number
    total: number
  }> = []
  for (const prog of input.programs) {
    for (const stage of prog.stages) {
      const remaining = stage.topics.filter((t) => !input.verifiedTopicIds.has(t.id)).length
      if (remaining > 0) {
        unverifiedStages.push({
          programSlug: prog.slug,
          programShort: prog.shortName,
          stageId: stage.id,
          title: stage.title,
          remaining,
          total: stage.topics.length,
        })
      }
    }
  }

  const pickedStageIds = new Set<string>()
  const stages: SmartActionLink[] = []
  for (const axis of weakAxes) {
    if (stages.length >= maxPerKind) break
    const meta = getAxisMeta(axis)
    const match =
      unverifiedStages.find(
        (s) => !pickedStageIds.has(s.stageId) && s.stageId === meta.stageId,
      ) ??
      unverifiedStages.find(
        (s) => !pickedStageIds.has(s.stageId) && s.programSlug === meta.programSlug,
      )
    if (match) {
      pickedStageIds.add(match.stageId)
      stages.push({
        id: `stage-${match.stageId}`,
        kind: "stage",
        axis,
        title: match.title,
        meta: `${match.programShort} · ${match.remaining}/${match.total} unverified`,
        badge: meta.shortLabel,
        href: `/programs/${match.programSlug}#${match.stageId}`,
      })
    }
  }
  for (const s of unverifiedStages) {
    if (stages.length >= maxPerKind) break
    if (pickedStageIds.has(s.stageId)) continue
    pickedStageIds.add(s.stageId)
    stages.push({
      id: `stage-${s.stageId}`,
      kind: "stage",
      axis: weakAxes[0],
      title: s.title,
      meta: `${s.programShort} · ${s.remaining}/${s.total} unverified`,
      badge: "Roadmap",
      href: `/programs/${s.programSlug}#${s.stageId}`,
    })
  }

  const all: SmartActionLink[] = []
  const maxLen = Math.max(problems.length, lessons.length, stages.length)
  for (let i = 0; i < maxLen; i++) {
    if (problems[i]) all.push(problems[i])
    if (stages[i]) all.push(stages[i])
    if (lessons[i]) all.push(lessons[i])
  }

  return { problems, lessons, stages, all }
}
