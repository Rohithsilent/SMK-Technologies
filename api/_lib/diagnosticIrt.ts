// Pure IRT 1PL (Rasch-lite) adaptive estimation engine for Vercel serverless APIs & Node tests.
// Zero @/ path aliases and zero client-only imports.

export type IrtObjectiveAxis =
  | "problemSolving"
  | "complexityIntuition"
  | "codeTracing"
  | "stackCoreCs"

export type IrtAxis = IrtObjectiveAxis | "liveDebugging"

export type IrtTier =
  | "Service / Mass Recruiter"
  | "Product Startup / Engineering"
  | "Full-Stack / AI Role"

export type IrtYear = "2nd Year" | "3rd Year" | "Final Year"

export type IrtSlug = "python" | "dsa" | "web-development" | "machine-learning"

export interface IrtResponse {
  id: string
  axis: IrtAxis
  a: number
  b: number
  correct: boolean
  elapsedMs?: number
  rapidGuess?: boolean
}

export interface BankItemLike {
  id: string
  axis: IrtObjectiveAxis
  a: number
  b: number
  trackTag: IrtTier | "all"
  roadmapSlug: IrtSlug
  stageId: string
  conceptLabel: string
}

export interface ThetaEstimate {
  theta: number
  se: number
  score: number
  ciMargin: number
}

const PRIOR_VARIANCE = 2.7
const PRIOR_PRECISION = 1 / PRIOR_VARIANCE
const SCORE_SLOPE = 1.25
const THETA_MIN = -3.2
const THETA_MAX = 3.2

export const OBJECTIVE_AXES: IrtObjectiveAxis[] = [
  "problemSolving",
  "complexityIntuition",
  "codeTracing",
  "stackCoreCs",
]

function sigmoid(x: number): number {
  if (x >= 18) return 1
  if (x <= -18) return 0
  return 1 / (1 + Math.exp(-x))
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

export function thetaToScore(theta: number): number {
  return clamp(Math.round(100 * sigmoid(SCORE_SLOPE * theta)), 5, 98)
}

/**
 * Computes regularized MAP ability estimate (theta) and Fisher-information SE
 * via damped Newton-Raphson. Converges cleanly even on all-correct/all-wrong vectors.
 */
export function estimateThetaMap(
  responses: IrtResponse[],
  priorMean = 0,
  priorPrecision = PRIOR_PRECISION,
): ThetaEstimate {
  let theta = clamp(priorMean, THETA_MIN, THETA_MAX)

  if (responses.length > 0) {
    for (let iter = 0; iter < 8; iter++) {
      let grad = -priorPrecision * (theta - priorMean)
      let info = priorPrecision
      for (const r of responses) {
        const a = r.a
        const p = sigmoid(a * (theta - r.b))
        const y = r.correct ? 1 : 0
        grad += a * (y - p)
        info += a * a * p * (1 - p)
      }
      const step = clamp(grad / info, -0.8, 0.8)
      theta = clamp(theta + step, THETA_MIN, THETA_MAX)
      if (Math.abs(step) < 1e-4) break
    }
  }

  let totalInfo = priorPrecision
  for (const r of responses) {
    const p = sigmoid(r.a * (theta - r.b))
    totalInfo += r.a * r.a * p * (1 - p)
  }
  const se = 1 / Math.sqrt(Math.max(totalInfo, 0.1))
  const pScore = sigmoid(SCORE_SLOPE * theta)
  const score = clamp(Math.round(100 * pScore), 5, 98)
  // Delta-method 90% CI margin on the logistic 0..100 score scale
  const dpDtheta = 100 * SCORE_SLOPE * pScore * (1 - pScore)
  const ciMargin = clamp(Math.round(1.645 * se * dpDtheta), 3, 15)

  return {
    theta: Number(theta.toFixed(3)),
    se: Number(se.toFixed(3)),
    score,
    ciMargin,
  }
}

export function estimateAxisScores(
  responses: IrtResponse[],
  overallTheta: number,
  debugRatio?: number,
): Record<IrtAxis, number> {
  const byAxis = new Map<IrtAxis, IrtResponse[]>()
  for (const r of responses) {
    const arr = byAxis.get(r.axis) ?? []
    arr.push(r)
    byAxis.set(r.axis, arr)
  }

  const calc = (axis: IrtObjectiveAxis) => {
    const items = byAxis.get(axis) ?? []
    if (items.length === 0) return thetaToScore(overallTheta)
    // Pull gently toward overallTheta so a 2-3 item axis doesn't swing to 0 or 100
    const est = estimateThetaMap(items, overallTheta * 0.5, 1.35)
    return est.score
  }

  let liveDebugging = thetaToScore(overallTheta)
  const dbgItems = byAxis.get("liveDebugging") ?? []
  if (typeof debugRatio === "number" && Number.isFinite(debugRatio)) {
    const base = Math.round(clamp(debugRatio, 0, 1) * 86) + 8
    const blend = Math.round(base * 0.78 + thetaToScore(overallTheta) * 0.22)
    liveDebugging = clamp(blend, 8, 98)
  } else if (dbgItems.length > 0) {
    liveDebugging = estimateThetaMap(dbgItems, overallTheta * 0.4, 1.1).score
  }

  return {
    problemSolving: calc("problemSolving"),
    complexityIntuition: calc("complexityIntuition"),
    codeTracing: calc("codeTracing"),
    liveDebugging,
    stackCoreCs: calc("stackCoreCs"),
  }
}

export function computeReadinessBand(
  score: number,
): "Foundation" | "Assessment-Ready" | "Product-Ready" {
  if (score >= 80) return "Product-Ready"
  if (score >= 50) return "Assessment-Ready"
  return "Foundation"
}

export function computeWeeksEta(
  score: number,
  targetTier: IrtTier,
  btechYear: IrtYear,
): number {
  const target =
    targetTier === "Full-Stack / AI Role"
      ? 82
      : targetTier === "Product Startup / Engineering"
        ? 80
        : 65
  const gap = target - score
  if (gap <= 0) return 0
  const weeklyGain = btechYear === "Final Year" ? 7 : btechYear === "3rd Year" ? 6 : 5
  return clamp(Math.ceil(gap / weeklyGain), 1, 16)
}

export function countAxes(responses: IrtResponse[]): Record<IrtAxis, number> {
  const counts: Record<IrtAxis, number> = {
    problemSolving: 0,
    complexityIntuition: 0,
    codeTracing: 0,
    stackCoreCs: 0,
    liveDebugging: 0,
  }
  for (const r of responses) {
    counts[r.axis] += 1
  }
  return counts
}

export interface SelectNextItemOptions {
  excludedIds?: string[]
  focusAxes?: IrtObjectiveAxis[]
  sessionKind?: "full" | "focus" | "axis"
  priorTheta?: number
}

/**
 * Selects the next highest-information unseen objective item with student-friendly
 * difficulty ramping: gentle Easy/Medium warm-up, balanced 4-axis coverage (>=2 each),
 * track-matched stackCoreCs items, optional repeat avoidance & focus-axis targeting,
 * and a Hard-question cap so average students are not overwhelmed by Hard items.
 */
export function selectNextItem<T extends BankItemLike & { difficulty?: "Easy" | "Medium" | "Hard" }>(
  bank: T[],
  askedIds: string[],
  responses: IrtResponse[],
  targetTier: IrtTier,
  currentTheta: number,
  rng: () => number = Math.random,
  options?: SelectNextItemOptions,
): T | null {
  const used = new Set(askedIds)
  const excluded = new Set(options?.excludedIds ?? [])
  const focusAxes = (options?.focusAxes ?? []).filter((ax): ax is IrtObjectiveAxis =>
    OBJECTIVE_AXES.includes(ax),
  )
  const sessionKind = options?.sessionKind ?? "full"

  const allUnasked = bank.filter((item) => !used.has(item.id))
  if (allUnasked.length === 0) return null

  // For focus / axis drills, keep items strictly inside the requested axes when available
  const axisFiltered =
    (sessionKind === "focus" || sessionKind === "axis") && focusAxes.length > 0
      ? allUnasked.filter((c) => focusAxes.includes(c.axis))
      : allUnasked
  const axisPool = axisFiltered.length > 0 ? axisFiltered : allUnasked

  // Prefer questions not seen in the student's recent attempts; fall back cleanly if exhausted
  const freshPool = excluded.size > 0 ? axisPool.filter((c) => !excluded.has(c.id)) : axisPool
  const candidates = freshPool.length > 0 ? freshPool : axisPool

  const stepIndex = responses.length
  const counts = countAxes(responses)
  const hardAskedCount = responses.filter((r) => r.b >= 0.9).length
  const maxHardAllowed =
    sessionKind === "full"
      ? targetTier === "Service / Mass Recruiter"
        ? 2
        : 3
      : 2

  let pool: T[] = []
  if (sessionKind === "focus" || sessionKind === "axis") {
    // Balance evenly across the targeted focus axes
    if (focusAxes.length > 1) {
      const minCount = Math.min(...focusAxes.map((ax) => counts[ax]))
      const lowest = new Set(focusAxes.filter((ax) => counts[ax] === minCount))
      pool = candidates.filter((c) => lowest.has(c.axis))
    } else {
      pool = candidates
    }
  } else {
    // Full adaptive run: guarantee >= 2 per objective axis, then bias extra slots toward weak axes
    const underCovered = OBJECTIVE_AXES.filter((ax) => counts[ax] < 2)
    if (underCovered.length > 0) {
      const minCount = Math.min(...underCovered.map((ax) => counts[ax]))
      const lowestAxes = new Set(underCovered.filter((ax) => counts[ax] === minCount))
      pool = candidates.filter((c) => lowestAxes.has(c.axis))
    } else {
      if (focusAxes.length > 0) {
        const weakExtra = candidates.filter((c) => focusAxes.includes(c.axis) && counts[c.axis] < 4)
        pool = weakExtra.length > 0 ? weakExtra : candidates.filter((c) => counts[c.axis] < 3)
      } else {
        pool = candidates.filter((c) => counts[c.axis] < 3)
      }
    }
  }
  if (pool.length === 0) pool = candidates

  // Difficulty gating so students get a smooth warm-up & fair mix
  const isHard = (item: T) => item.difficulty === "Hard" || item.b >= 0.9
  const priorTheta = clamp(options?.priorTheta ?? 0, -1.2, 1.2)
  let gatedPool = pool
  if (stepIndex === 0) {
    if (priorTheta >= 0.55) {
      // Returning strong students warm up at Medium instead of always Easy
      const warmMed = pool.filter((c) => c.b >= -0.4 && c.b <= 0.45)
      if (warmMed.length > 0) gatedPool = warmMed
    } else {
      const easyStart = pool.filter((c) => c.b < -0.5)
      if (easyStart.length > 0) gatedPool = easyStart
    }
  } else if (stepIndex <= 2 && sessionKind === "full") {
    const warm = pool.filter((c) => (priorTheta >= 0.55 ? c.b <= 0.65 : c.b <= 0.15))
    if (warm.length > 0) gatedPool = warm
  } else if (stepIndex <= 6) {
    const allowHard = hardAskedCount < 1 && currentTheta >= 0.9
    if (!allowHard) {
      const nonHard = pool.filter((c) => !isHard(c))
      if (nonHard.length > 0) gatedPool = nonHard
    }
  } else {
    const allowHard = hardAskedCount < maxHardAllowed && currentTheta >= 0.65
    if (!allowHard) {
      const nonHard = pool.filter((c) => !isHard(c))
      if (nonHard.length > 0) gatedPool = nonHard
    }
  }

  // Prefer track-relevant stackCoreCs items when available
  const preferredPool = gatedPool.filter(
    (c) => c.axis !== "stackCoreCs" || c.trackTag === targetTier || c.trackTag === "all",
  )
  const finalPool = preferredPool.length > 0 ? preferredPool : gatedPool

  const targetB =
    stepIndex === 0
      ? priorTheta >= 0.55
        ? clamp(priorTheta * 0.6, -0.3, 0.5)
        : -1.0
      : stepIndex <= 2 && sessionKind === "full"
        ? clamp(currentTheta - 0.3, -1.2, 0.45)
        : clamp(currentTheta - 0.15, -1.3, 1.15)

  // On step 0, pick randomly across the opening zone so every retake feels fresh
  if (stepIndex === 0) {
    const openPool =
      sessionKind === "full" && priorTheta < 0.55
        ? candidates.filter((c) => c.b < -0.5)
        : finalPool
    const pickFrom = openPool.length > 0 ? openPool : finalPool
    return pickFrom[Math.floor(rng() * pickFrom.length)] ?? pickFrom[0]
  }

  const scored = finalPool.map((item) => {
    const p = sigmoid(item.a * (targetB - item.b))
    const fisherInfo = item.a * item.a * p * (1 - p)
    const trackBonus = item.axis === "stackCoreCs" && item.trackTag === targetTier ? 0.08 : 0
    return { item, score: fisherInfo + trackBonus }
  })
  scored.sort((a, b) => b.score - a.score)

  const topScore = scored[0].score
  const nearTop = scored.filter((s) => topScore - s.score <= 0.06)
  return nearTop[Math.floor(rng() * nearTop.length)]?.item ?? scored[0].item
}

export function selectDebugTaskId(
  currentTheta: number,
  targetTier: IrtTier,
  excludedIds: string[] = [],
  rng: () => number = Math.random,
): string {
  const excluded = new Set(excludedIds)
  const easyIds = [
    "diag-dbg-two-sum",
    "diag-dbg-valid-brackets",
    "diag-dbg-valid-palindrome",
    "diag-dbg-subarray-sum-k",
  ]
  const mediumIds = [
    "diag-dbg-binary-search",
    "diag-dbg-sliding-window",
    "diag-dbg-max-subarray",
    "diag-dbg-next-greater",
    "diag-dbg-min-subarray-len",
    "diag-dbg-product-except-self",
  ]
  const hardIds = [
    "diag-dbg-house-robber",
    "diag-dbg-rotated-search",
    "diag-dbg-coin-change",
    "diag-dbg-trapping-rain",
  ]

  const tiers =
    currentTheta < -0.15
      ? [easyIds, mediumIds, hardIds]
      : currentTheta >= 0.9 && targetTier !== "Service / Mass Recruiter"
        ? [hardIds, mediumIds, easyIds]
        : targetTier === "Service / Mass Recruiter"
          ? [easyIds, mediumIds, hardIds]
          : [mediumIds, hardIds, easyIds]

  for (const tierList of tiers) {
    const fresh = tierList.filter((id) => !excluded.has(id))
    if (fresh.length > 0) {
      return fresh[Math.floor(rng() * fresh.length)] ?? fresh[0]
    }
  }
  const fallbackPool = tiers[0]
  return fallbackPool[Math.floor(rng() * fallbackPool.length)] ?? fallbackPool[0]
}

export interface StudentSignalAttempt {
  mode?: string
  sessionKind?: string
  theta?: number
  overallScore?: number
  problemSolving?: number
  complexityIntuition?: number
  codeTracing?: number
  liveDebugging?: number
  stackReadiness?: number
  askedIds?: string[]
  debugTaskId?: string
  createdAtMs: number
}

export interface StudentPriorContext {
  priorTheta: number
  priorScore?: number
  weakAxes: IrtAxis[]
  excludedIds: string[]
  solvedProblems: number
  verifiedTopics: number
  skippedRecentCount: number
}

/**
 * Pure server-side signal blender that converts a student's real attempt history,
 * solved Coding Tests, verified roadmap topics, and LeetCode stats into a safe,
 * bounded prior ability estimate, weak-axis focus list, and recent-item exclusion set.
 */
export function computeStudentPriorContext(input: {
  attempts: StudentSignalAttempt[]
  verifiedTopicCount: number
  passedProblemCount: number
  leetcodeSolvedCount: number
}): StudentPriorContext {
  const sorted = [...input.attempts].sort((a, b) => b.createdAtMs - a.createdAtMs)
  const latestFull =
    sorted.find((a) => (!a.sessionKind || a.sessionKind === "full") && typeof a.overallScore === "number") ??
    sorted.find((a) => typeof a.overallScore === "number")

  let baseTheta = 0
  if (latestFull) {
    if (typeof latestFull.theta === "number" && Number.isFinite(latestFull.theta)) {
      baseTheta = clamp(latestFull.theta, -1.2, 1.2)
    } else if (typeof latestFull.overallScore === "number") {
      // Invert logistic score gently into theta space
      const p = clamp(latestFull.overallScore / 100, 0.1, 0.9)
      baseTheta = clamp(Math.log(p / (1 - p)) / SCORE_SLOPE, -1.2, 1.2)
    }
  }

  // Gentle positive boost from real practice milestones (never jumps beyond +0.35 on its own)
  const practiceBoost = clamp(
    input.passedProblemCount * 0.015 + input.verifiedTopicCount * 0.008 + input.leetcodeSolvedCount * 0.003,
    0,
    0.35,
  )
  const priorTheta = Number(clamp(baseTheta * 0.75 + practiceBoost, -1.0, 1.15).toFixed(3))

  const weakAxes: IrtAxis[] = []
  if (latestFull) {
    const axisEntries: Array<[IrtAxis, number]> = [
      ["problemSolving", Number(latestFull.problemSolving ?? 50)],
      ["complexityIntuition", Number(latestFull.complexityIntuition ?? 50)],
      ["codeTracing", Number(latestFull.codeTracing ?? 50)],
      ["liveDebugging", Number(latestFull.liveDebugging ?? 50)],
      ["stackCoreCs", Number(latestFull.stackReadiness ?? 50)],
    ]
    axisEntries.sort((a, b) => a[1] - b[1])
    weakAxes.push(axisEntries[0][0], axisEntries[1][0])
  } else {
    weakAxes.push("problemSolving", "complexityIntuition")
  }

  const excludedSet = new Set<string>()
  for (const att of sorted.slice(0, 2)) {
    for (const id of att.askedIds ?? []) {
      if (excludedSet.size < 24 && typeof id === "string") excludedSet.add(id)
    }
    if (att.debugTaskId && excludedSet.size < 24) excludedSet.add(att.debugTaskId)
  }
  const excludedIds = Array.from(excludedSet)

  return {
    priorTheta,
    priorScore: latestFull?.overallScore,
    weakAxes,
    excludedIds,
    solvedProblems: input.passedProblemCount,
    verifiedTopics: input.verifiedTopicCount,
    skippedRecentCount: excludedIds.length,
  }
}

export interface StudyPlanStepLike {
  title: string
  reason: string
  programSlug: IrtSlug
  stageId: string
  href: string
  priority: "Priority 1" | "Priority 2" | "Priority 3"
}

const AXIS_RECOMMENDATIONS: Record<
  IrtAxis,
  (tier: IrtTier, year: IrtYear) => Omit<StudyPlanStepLike, "priority">
> = {
  complexityIntuition: () => ({
    title: "Big-O Bounds & Constraint Intuition",
    reason: "Sharpen 10^5 vs 10^8 runtime limits to eliminate TLE verdicts.",
    programSlug: "dsa",
    stageId: "dsa-s1",
    href: "/programs/dsa#dsa-s1",
  }),
  problemSolving: () => ({
    title: "Hashing, Prefix Sum & Binary Search Patterns",
    reason: "Convert unfamiliar problems into repeatable linear/log-linear patterns.",
    programSlug: "dsa",
    stageId: "dsa-s3",
    href: "/programs/dsa#dsa-s3",
  }),
  codeTracing: (_tier, year) => ({
    title: year === "2nd Year" ? "Loops, Functions & Call Stack Tracing" : "Sliding Window & Recursion Dry-Runs",
    reason: "Eliminate off-by-one, mutation, and recursion return bugs.",
    programSlug: year === "2nd Year" ? "python" : "dsa",
    stageId: year === "2nd Year" ? "py-s2" : "dsa-s2",
    href: year === "2nd Year" ? "/programs/python#py-s2" : "/programs/dsa#dsa-s2",
  }),
  liveDebugging: (_tier, year) => ({
    title: "Single-Pass Hashing & Edge-Case Debugging",
    reason: "Practice fixing index, pointer, and stack guards under time limits.",
    programSlug: year === "2nd Year" ? "python" : "dsa",
    stageId: year === "2nd Year" ? "py-s3" : "dsa-s2",
    href: year === "2nd Year" ? "/programs/python#py-s3" : "/programs/dsa#dsa-s2",
  }),
  stackCoreCs: (tier) =>
    tier === "Full-Stack / AI Role"
      ? {
          title: "React State, REST APIs & ML Pipelines",
          reason: "Solidify production architecture concepts for full-stack/AI interviews.",
          programSlug: "web-development",
          stageId: "web-s2",
          href: "/programs/web-development#web-s2",
        }
      : {
          title: "Core CS, SQL Indexing & Collections",
          reason: "Build reliable CS fundamentals tested alongside coding rounds.",
          programSlug: "python",
          stageId: "py-s3",
          href: "/programs/python#py-s3",
        },
}

export function buildStudyPlan(
  axes: Record<IrtAxis, number>,
  targetTier: IrtTier,
  btechYear: IrtYear,
): StudyPlanStepLike[] {
  const ordered = (Object.keys(axes) as IrtAxis[]).sort((a, b) => axes[a] - axes[b])
  const plan: StudyPlanStepLike[] = []
  const seenHref = new Set<string>()

  for (const axis of ordered) {
    if (plan.length >= 3) break
    const rec = AXIS_RECOMMENDATIONS[axis](targetTier, btechYear)
    if (seenHref.has(rec.href)) continue
    seenHref.add(rec.href)
    const priority: StudyPlanStepLike["priority"] =
      plan.length === 0 ? "Priority 1" : plan.length === 1 ? "Priority 2" : "Priority 3"
    plan.push({ ...rec, priority })
  }

  const fallbacks: Array<Omit<StudyPlanStepLike, "priority">> = [
    {
      title: "Two Pointers, Sliding Window & Timed Drills",
      reason: "Improve submission speed on unseen array and string problems.",
      programSlug: "dsa",
      stageId: "dsa-s2",
      href: "/programs/dsa#dsa-s2",
    },
    {
      title: "Trees, Graphs & Dynamic Programming",
      reason: "Cover high-weightage Product Engineering interview patterns.",
      programSlug: "dsa",
      stageId: "dsa-s5",
      href: "/programs/dsa#dsa-s5",
    },
    {
      title: "Production Web Deployment & Projects",
      reason: "Ship a mentor-verified app for your public skill transcript.",
      programSlug: "web-development",
      stageId: "web-s4",
      href: "/programs/web-development#web-s4",
    },
  ]

  for (const fb of fallbacks) {
    if (plan.length >= 3) break
    if (seenHref.has(fb.href)) continue
    seenHref.add(fb.href)
    const priority: StudyPlanStepLike["priority"] =
      plan.length === 0 ? "Priority 1" : plan.length === 1 ? "Priority 2" : "Priority 3"
    plan.push({ ...fb, priority })
  }

  return plan.slice(0, 3)
}
