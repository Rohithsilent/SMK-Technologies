import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  GraduationCap,
  History,
  Lightbulb,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Terminal,
  Timer,
  TrendingUp,
  X,
} from "lucide-react"
import InlineCodeText from "@/components/InlineCodeText"
import { Button } from "@/components/ui/button"
import { EmptyState, InfoTip } from "@/components/ui/visual-primitives"
import { useAuth } from "@/context/AuthContext"
import { programs } from "@/data/roadmaps"
import {
  DiagnosticRadarComparison,
  DiagnosticTrendChart,
} from "@/features/student/StudentDiagnosticCharts"
import { useStudentData } from "@/features/student/StudentDataContext"
import { StudentShell } from "@/features/student/StudentShell"
import { runSandboxedCode, type CodeRunResult, type SupportedLanguage } from "@/lib/codeRunner"
import {
  finishDiagnosticSession,
  startDiagnosticSession,
  submitDiagnosticAnswer,
  type BtechYear,
  type TargetHiringTier,
} from "@/lib/diagnosticEngine"
import type {
  DiagnosticAxis,
  DiagnosticAxisCounts,
  DiagnosticMode,
  DiagnosticPersonalizedSignals,
  DiagnosticResultV2,
  DiagnosticReviewItem,
  DiagnosticSessionKind,
  PublicDebugChallenge,
  PublicDiagnosticItem,
} from "@/lib/diagnosticTypes"
import { OA_PROBLEMS } from "@/lib/oaEngine"
import {
  buildScoreTrendPoints,
  buildSmartActionLinks,
  computeNextOfficialCooldownIso,
  DIAGNOSTIC_AXIS_META,
  formatShortDate,
  getAxisMeta,
  getDiagnosticAxesObject,
  getDiagnosticKindLabel,
  getDiagnosticTimestampMs,
  getWeakAxesFromDiagnostic,
  isOfficialDiagnostic,
} from "@/lib/studentDiagnosticHelpers"
import type { PersistedDiagnostic } from "@/types/lms"

const CodeEditor = lazy(() =>
  import("@/components/CodeEditor").then((m) => ({ default: m.CodeEditor })),
)

const TIERS: TargetHiringTier[] = [
  "Service / Mass Recruiter",
  "Product Startup / Engineering",
  "Full-Stack / AI Role",
]

const LANGUAGES: Array<{ id: SupportedLanguage; label: string }> = [
  { id: "python", label: "Python 3" },
  { id: "javascript", label: "JavaScript" },
  { id: "cpp", label: "C++ 17" },
  { id: "java", label: "Java 17" },
]

const DIFF_STYLES: Record<string, string> = {
  Easy: "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]",
  Medium: "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]",
  Hard: "border-accent/45 bg-[var(--coral-bg)] text-path-accent",
}

type ViewMode = "hub" | "active" | "results"

function formatClock(secs: number): string {
  const mins = Math.floor(secs / 60)
  const rem = secs % 60
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`
}

function formatCooldown(iso: string | null): string | null {
  if (!iso) return null
  const diffMs = Date.parse(iso) - Date.now()
  if (!Number.isFinite(diffMs) || diffMs <= 0) return null
  const hrs = Math.floor(diffMs / 3_600_000)
  const mins = Math.ceil((diffMs % 3_600_000) / 60_000)
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
}

function ReviewList({
  items,
  onNavigate,
}: {
  items: DiagnosticReviewItem[]
  onNavigate: (href: string) => void
}) {
  const [openId, setOpenId] = useState<string | null>(
    () => items.find((i) => !i.correct)?.id ?? items[0]?.id ?? null,
  )

  return (
    <div className="divide-y divide-border/70 border border-border/80">
      {items.map((item, idx) => {
        const isOpen = openId === item.id
        return (
          <div key={`${item.id}-${idx}`} className="bg-background/40">
            <button
              type="button"
              onClick={() => setOpenId((cur) => (cur === item.id ? null : item.id))}
              aria-expanded={isOpen}
              className="flex w-full items-start justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-secondary/40 cursor-pointer"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <span
                  className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center border font-mono text-[11px] font-bold ${
                    item.correct
                      ? "border-emerald-500/45 bg-emerald-500/10 text-[var(--success-ink)]"
                      : "border-accent/45 bg-[var(--coral-bg)] text-path-accent"
                  }`}
                >
                  {item.correct ? "✓" : "×"}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                    <span>{getAxisMeta(item.axis).shortLabel}</span>
                    <span className={`border px-1.5 py-0 ${DIFF_STYLES[item.difficulty] ?? ""}`}>
                      {item.difficulty}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    <InlineCodeText text={item.conceptLabel || item.prompt} />
                  </p>
                </div>
              </div>
              {isOpen ? (
                <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              ) : (
                <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
            </button>

            {isOpen && (
              <div className="space-y-2.5 border-t border-border/60 bg-secondary/20 px-3.5 py-3 text-sm">
                <p className="leading-6 text-foreground">
                  <InlineCodeText text={item.prompt} />
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="border border-border/70 bg-background/60 p-2.5">
                    <span className="font-mono text-[11px] text-muted-foreground">Your answer</span>
                    <p
                      className={`mt-0.5 text-xs font-medium ${
                        item.correct ? "text-[var(--success-ink)]" : "text-path-accent"
                      }`}
                    >
                      <InlineCodeText text={item.selectedLabel} />
                    </p>
                  </div>
                  <div className="border border-emerald-500/35 bg-emerald-500/5 p-2.5">
                    <span className="font-mono text-[11px] text-muted-foreground">Correct</span>
                    <p className="mt-0.5 text-xs font-medium text-foreground">
                      <InlineCodeText text={item.correctLabel} />
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  <InlineCodeText text={item.explanation} />
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate(item.href)}
                  className="inline-flex items-center gap-1 font-mono text-xs font-medium text-path-accent hover:underline cursor-pointer"
                >
                  Open Roadmap Stage <ArrowUpRight className="size-3" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function StudentDiagnosticHubPage() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const {
    diagnostics,
    officialDiagnostics,
    latestDiagnostic,
    latestOfficialDiagnostic,
    verifiedTopicIds,
    oaSubmissions,
    oaProblems,
    lessons,
    completedLessonIds,
    leetcodeCompletions,
  } = useStudentData()

  const btechYear: BtechYear = profile?.btechYear ?? "3rd Year"
  const [view, setView] = useState<ViewMode>("hub")
  const [targetTier, setTargetTier] = useState<TargetHiringTier>(() => {
    const saved = latestOfficialDiagnostic?.targetTier
    if (saved && TIERS.includes(saved as TargetHiringTier)) return saved as TargetHiringTier
    return "Product Startup / Engineering"
  })
  const [preferredLang, setPreferredLang] = useState<SupportedLanguage>("python")
  const [selectedAxis, setSelectedAxis] = useState<DiagnosticAxis>("problemSolving")
  const [compareMode, setCompareMode] = useState<"previous" | "baseline">("previous")
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null)
  const [confirmExit, setConfirmExit] = useState(false)

  // Active runner state
  const [sessionToken, setSessionToken] = useState("")
  const [sessionKind, setSessionKind] = useState<DiagnosticSessionKind>("full")
  const [focusAxes, setFocusAxes] = useState<DiagnosticAxis[]>([])
  const [skippedRecentCount, setSkippedRecentCount] = useState(0)
  const [signals, setSignals] = useState<DiagnosticPersonalizedSignals | null>(null)
  const [mode, setMode] = useState<DiagnosticMode>("practice")
  const [nextOfficialAt, setNextOfficialAt] = useState<string | null>(null)
  const [stepIndex, setStepIndex] = useState(0)
  const [totalSteps, setTotalSteps] = useState(12)
  const [axisCounts, setAxisCounts] = useState<DiagnosticAxisCounts>({
    problemSolving: 0,
    complexityIntuition: 0,
    codeTracing: 0,
    stackCoreCs: 0,
    liveDebugging: 0,
  })
  const [currentItem, setCurrentItem] = useState<PublicDiagnosticItem | PublicDebugChallenge | null>(
    null,
  )
  const [selectedOption, setSelectedOption] = useState("")
  const [busy, setBusy] = useState(false)
  const [apiError, setApiError] = useState("")
  const itemStartMsRef = useRef(Date.now())

  const [debugLang, setDebugLang] = useState<SupportedLanguage>("python")
  const [debugCode, setDebugCode] = useState("")
  const [debugRunResult, setDebugRunResult] = useState<CodeRunResult | null>(null)
  const [debugRunning, setDebugRunning] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [mobileDebugTab, setMobileDebugTab] = useState<"problem" | "code" | "output">("problem")

  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [result, setResult] = useState<DiagnosticResultV2 | null>(null)

  useEffect(() => {
    if (view !== "active") return
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [view])

  useEffect(() => {
    if (view !== "active" || currentItem?.kind !== "objective") return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const map: Record<string, string> = { "1": "a", "2": "b", "3": "c", "4": "d" }
      const mapped = map[e.key]
      if (mapped && currentItem.options.some((o) => o.id === mapped)) {
        setSelectedOption(mapped)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [view, currentItem])

  // Computed student signals & analytics
  const passedProblemIds = useMemo(
    () => new Set(oaSubmissions.filter((s) => s.status === "passed").map((s) => s.problemId)),
    [oaSubmissions],
  )
  const allProblems = useMemo(() => {
    const seen = new Set<string>()
    const merged: Array<{
      id: string
      title: string
      pattern?: string
      difficulty?: string
      roadmapSlug?: string
      roadmapStageId?: string
    }> = []
    for (const p of [...oaProblems, ...OA_PROBLEMS]) {
      if (seen.has(p.id)) continue
      seen.add(p.id)
      merged.push(p)
    }
    return merged
  }, [oaProblems])

  const weakAxes = useMemo(
    () => getWeakAxesFromDiagnostic(latestOfficialDiagnostic ?? latestDiagnostic, 2),
    [latestOfficialDiagnostic, latestDiagnostic],
  )
  const weakestAxis = weakAxes[0]

  useEffect(() => {
    if (weakestAxis) setSelectedAxis(weakestAxis)
  }, [weakestAxis])

  const prevOfficial = officialDiagnostics[1] ?? null
  const officialDelta =
    latestOfficialDiagnostic && prevOfficial
      ? latestOfficialDiagnostic.overallScore - prevOfficial.overallScore
      : null

  const cooldownIso = useMemo(
    () => computeNextOfficialCooldownIso(latestOfficialDiagnostic),
    [latestOfficialDiagnostic],
  )
  const cooldownLabel = formatCooldown(cooldownIso ?? nextOfficialAt)

  const radarLatest = latestOfficialDiagnostic ?? latestDiagnostic
  const radarPrevious = useMemo<PersistedDiagnostic | null>(() => {
    if (!radarLatest) return null
    const pool = officialDiagnostics.length >= 2 ? officialDiagnostics : diagnostics
    if (pool.length < 2) return null
    return compareMode === "baseline" ? pool[pool.length - 1] : pool[1]
  }, [radarLatest, officialDiagnostics, diagnostics, compareMode])

  const trendPoints = useMemo(() => buildScoreTrendPoints(diagnostics, 16), [diagnostics])

  const smartLinks = useMemo(
    () =>
      buildSmartActionLinks({
        latest: latestOfficialDiagnostic ?? latestDiagnostic,
        passedProblemIds,
        problems: allProblems,
        completedLessonIds,
        lessons,
        verifiedTopicIds,
        programs,
        maxPerKind: 2,
      }),
    [
      latestOfficialDiagnostic,
      latestDiagnostic,
      passedProblemIds,
      allProblems,
      completedLessonIds,
      lessons,
      verifiedTopicIds,
    ],
  )

  const resultPrevAxes = useMemo(() => {
    if (!result) return null
    const candidate =
      result.mode === "official" ? officialDiagnostics[1] ?? officialDiagnostics[0] : latestDiagnostic
    return candidate ? getDiagnosticAxesObject(candidate) : null
  }, [result, officialDiagnostics, latestDiagnostic])

  // Start any of the 3 personalized diagnostic modes
  async function launchDiagnostic(kind: DiagnosticSessionKind, axis?: DiagnosticAxis) {
    setApiError("")
    setBusy(true)
    setConfirmExit(false)
    try {
      const authToken = user ? await user.getIdToken().catch(() => undefined) : undefined
      const data = await startDiagnosticSession({
        btechYear,
        targetTier,
        language: preferredLang,
        sessionKind: kind,
        focusAxis: kind === "axis" ? axis : undefined,
        authToken,
      })
      setSessionToken(data.sessionToken)
      setSessionKind(data.sessionKind ?? kind)
      setFocusAxes(data.focusAxes ?? (kind === "axis" && axis ? [axis] : []))
      setSkippedRecentCount(data.skippedRecentCount ?? 0)
      setSignals(data.personalizedSignals ?? null)
      setMode(data.mode)
      setNextOfficialAt(data.nextOfficialAt)
      setStepIndex(data.stepIndex)
      setTotalSteps(data.totalSteps)
      setAxisCounts(data.axisCounts)
      setCurrentItem(data.item)
      setSelectedOption("")
      setDebugLang(preferredLang)
      if (data.item.kind === "debug") {
        setDebugCode(data.item.buggyStarter[preferredLang])
        setMobileDebugTab("problem")
      } else {
        setDebugCode("")
      }
      setDebugRunResult(null)
      setShowHint(false)
      setElapsedSeconds(0)
      setResult(null)
      itemStartMsRef.current = Date.now()
      setView("active")
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Could not start diagnostic session.")
    } finally {
      setBusy(false)
    }
  }

  async function handleFinish(skipDebug = false, overrideToken?: string) {
    setApiError("")
    setBusy(true)
    try {
      const graded = await finishDiagnosticSession({
        sessionToken: overrideToken ?? sessionToken,
        debugLanguage: debugLang,
        debugCode: skipDebug ? "" : debugCode,
        skipDebug,
      })
      setResult(graded)
      setView("results")
      if (graded.nextOfficialAt) setNextOfficialAt(graded.nextOfficialAt)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Could not finish diagnostic.")
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmitObjective() {
    if (!currentItem || currentItem.kind !== "objective" || !selectedOption) return
    setApiError("")
    setBusy(true)
    try {
      const elapsedMs = Math.max(0, Date.now() - itemStartMsRef.current)
      const data = await submitDiagnosticAnswer({
        sessionToken,
        itemId: currentItem.id,
        optionId: selectedOption,
        elapsedMs,
      })
      setSessionToken(data.sessionToken)
      setStepIndex(data.stepIndex)
      setTotalSteps(data.totalSteps)
      setAxisCounts(data.axisCounts)

      if (data.readyToFinish) {
        await handleFinish(true, data.sessionToken)
        return
      }

      setCurrentItem(data.item)
      setSelectedOption("")
      itemStartMsRef.current = Date.now()

      if (data.item.kind === "debug") {
        setDebugLang(preferredLang)
        setDebugCode(data.item.buggyStarter[preferredLang])
        setDebugRunResult(null)
        setShowHint(false)
        setMobileDebugTab("problem")
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Could not submit answer.")
    } finally {
      setBusy(false)
    }
  }

  function switchDebugLanguage(lang: SupportedLanguage) {
    if (currentItem?.kind !== "debug") return
    setDebugLang(lang)
    setDebugCode(currentItem.buggyStarter[lang])
    setDebugRunResult(null)
  }

  async function handleRunSampleDebug() {
    if (currentItem?.kind !== "debug") return
    setDebugRunning(true)
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileDebugTab("output")
    }
    try {
      const authToken = user ? await user.getIdToken().catch(() => undefined) : undefined
      const outcome = await runSandboxedCode({
        language: debugLang,
        code: debugCode,
        functionName: currentItem.functionNames[debugLang],
        testCases: currentItem.sampleTestCases,
        authToken,
      })
      setDebugRunResult(outcome)
    } catch (err) {
      setDebugRunResult({
        language: debugLang,
        engineLabel: "SMK Browser Sandbox",
        passedCount: 0,
        totalCount: currentItem.sampleTestCases.length,
        allPassed: false,
        totalRuntimeMs: 0,
        compileError: err instanceof Error ? err.message : "Execution failed.",
        outcomes: [],
      })
    } finally {
      setDebugRunning(false)
    }
  }

  // Delta lookup for each attempt in history
  const historyDeltaById = useMemo(() => {
    const map = new Map<string, number | null>()
    for (let i = 0; i < diagnostics.length; i++) {
      const cur = diagnostics[i]
      const curOfficial = isOfficialDiagnostic(cur)
      const prev = diagnostics.slice(i + 1).find((d) => isOfficialDiagnostic(d) === curOfficial)
      map.set(cur.id, prev ? cur.overallScore - prev.overallScore : null)
    }
    return map
  }, [diagnostics])

  const leetcodeTotal = profile?.leetcodeVerified
    ? Math.max(profile.leetcodeStats?.total ?? 0, leetcodeCompletions.length)
    : leetcodeCompletions.length

  const statusChips =
    view === "active" ? (
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
        <span
          className={`border px-2 py-0.5 font-semibold uppercase ${
            mode === "official"
              ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
              : "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]"
          }`}
        >
          {mode === "official" ? "Official" : "Practice"}
        </span>
        <span className="inline-flex items-center gap-1 border border-border bg-secondary/40 px-2 py-0.5 text-foreground">
          <Timer className="size-3 text-path-accent" aria-hidden="true" />
          {formatClock(elapsedSeconds)}
        </span>
        <span className="border border-border bg-background px-2 py-0.5 text-muted-foreground">
          <strong className="text-foreground">{Math.min(stepIndex + 1, totalSteps)}</strong>/
          {totalSteps}
        </span>
      </div>
    ) : undefined

  const headerActions =
    view === "active" ? (
      confirmExit ? (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setConfirmExit(false)}
            className="cursor-pointer"
          >
            Stay
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setConfirmExit(false)
              setView("hub")
            }}
            className="cursor-pointer"
          >
            Exit Run
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setConfirmExit(true)}
          className="cursor-pointer"
        >
          Exit to Hub
        </Button>
      )
    ) : view === "results" ? (
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => setView("hub")}
        className="cursor-pointer"
      >
        Back to Hub
      </Button>
    ) : undefined

  return (
    <StudentShell
      activePath="/portal/diagnostic"
      title={view === "active" ? "Adaptive Check-In" : view === "results" ? "Check-In Results" : "Diagnostic Hub"}
      statusChips={statusChips}
      headerActions={headerActions}
      helpContent={
        <>
          <p className="font-semibold text-foreground">How personalized scoring works</p>
          <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
            <li>• Official check-ins update your TPO score &amp; transcript (24h gap).</li>
            <li>• Focus &amp; Topic drills are unlimited and saved to personal history only.</li>
            <li>• Recent questions are skipped automatically so every run feels fresh.</li>
          </ul>
        </>
      }
      onNavigate={(href) => navigate(href)}
    >
      {apiError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 border border-accent/50 bg-[var(--coral-bg)] px-4 py-3 text-sm text-foreground"
        >
          <span>{apiError}</span>
          <button
            type="button"
            onClick={() => setApiError("")}
            aria-label="Dismiss error"
            className="shrink-0 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ─── HUB VIEW ─── */}
      {view === "hub" && (
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <div className="editorial-panel min-w-0 border p-3.5 sm:p-5">
              <p className="font-mono text-xs text-muted-foreground">Official Score</p>
              <p className="mt-1.5 font-display text-3xl text-foreground tabular-nums sm:text-4xl">
                {latestOfficialDiagnostic ? `${latestOfficialDiagnostic.overallScore}%` : "—"}
              </p>
              <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                {latestOfficialDiagnostic?.readinessBand ?? "No official run yet"}
              </p>
            </div>

            <div className="editorial-panel min-w-0 border p-3.5 sm:p-5">
              <p className="font-mono text-xs text-muted-foreground">Score Change</p>
              <p
                className={`mt-1.5 font-display text-3xl tabular-nums sm:text-4xl ${
                  officialDelta === null
                    ? "text-foreground"
                    : officialDelta > 0
                      ? "text-[var(--success-ink)]"
                      : officialDelta < 0
                        ? "text-path-accent"
                        : "text-foreground"
                }`}
              >
                {officialDelta === null
                  ? "—"
                  : officialDelta > 0
                    ? `+${officialDelta}`
                    : `${officialDelta}`}
              </p>
              <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                {officialDelta === null ? "Needs 2 official runs" : "vs previous official"}
              </p>
            </div>

            <div className="editorial-panel min-w-0 border p-3.5 sm:p-5">
              <p className="font-mono text-xs text-muted-foreground">Weakest Axis</p>
              <p className="mt-1.5 truncate font-display text-2xl text-path-accent sm:text-3xl">
                {latestOfficialDiagnostic || latestDiagnostic
                  ? getAxisMeta(weakestAxis).shortLabel
                  : "—"}
              </p>
              <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                {latestOfficialDiagnostic || latestDiagnostic
                  ? `${getDiagnosticAxesObject(latestOfficialDiagnostic ?? latestDiagnostic!)[weakestAxis]}% current`
                  : "Take check-in to detect"}
              </p>
            </div>

            <div className="editorial-panel min-w-0 border p-3.5 sm:p-5">
              <p className="font-mono text-xs text-muted-foreground">Check-Ins</p>
              <p className="mt-1.5 font-display text-3xl text-foreground tabular-nums sm:text-4xl">
                {diagnostics.length}
              </p>
              <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground tabular-nums">
                {officialDiagnostics.length} official · {diagnostics.length - officialDiagnostics.length} drills
              </p>
            </div>
          </div>

          {/* Preferences + Live Signal Chips */}
          <section className="editorial-panel min-w-0 border p-3.5 light:!bg-secondary sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] sm:text-xs">
                <span className="inline-flex items-center gap-1 border border-border bg-background/70 px-2 py-1 text-foreground">
                  <Sparkles className="size-3 text-path-accent" aria-hidden="true" />
                  {btechYear}
                </span>
                <span className="border border-border bg-background/70 px-2 py-1 text-muted-foreground tabular-nums">
                  {passedProblemIds.size} Tests Solved
                </span>
                <span className="border border-border bg-background/70 px-2 py-1 text-muted-foreground tabular-nums">
                  {verifiedTopicIds.size} Topics Verified
                </span>
                {leetcodeTotal > 0 && (
                  <span className="border border-border bg-background/70 px-2 py-1 text-muted-foreground tabular-nums">
                    {leetcodeTotal} LeetCode
                  </span>
                )}
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <label className="sr-only" htmlFor="hub-target-tier">
                  Target track
                </label>
                <select
                  id="hub-target-tier"
                  value={targetTier}
                  onChange={(e) => setTargetTier(e.target.value as TargetHiringTier)}
                  className="form-control min-h-9 min-w-0 flex-1 py-1.5 text-xs sm:flex-none sm:text-[13px]"
                >
                  {TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <label className="sr-only" htmlFor="hub-code-lang">
                  Debug language
                </label>
                <select
                  id="hub-code-lang"
                  value={preferredLang}
                  onChange={(e) => setPreferredLang(e.target.value as SupportedLanguage)}
                  className="form-control min-h-9 py-1.5 font-mono text-xs sm:text-[13px]"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* 3 Launch Modes */}
          <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Mode 1: Smart Adaptive Check-In */}
            <section className="editorial-panel flex min-w-0 flex-col justify-between border p-4 light:!bg-secondary sm:p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-path-accent">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    {cooldownLabel ? "Practice Run" : "Official Run"}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    12 items · ~8 min
                  </span>
                </div>
                <h2 className="mt-2 font-display text-2xl text-foreground sm:text-[28px]">
                  Smart Adaptive Check-In
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[11px]">
                  <span className="border border-border bg-background/60 px-2 py-0.5 text-muted-foreground">
                    Skips recent items
                  </span>
                  <span className="border border-border bg-background/60 px-2 py-0.5 text-muted-foreground">
                    Weights weak axes
                  </span>
                  {cooldownLabel && (
                    <span className="inline-flex items-center gap-1 border border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] px-2 py-0.5 text-[var(--svg-blue-ink)]">
                      <Clock className="size-3" aria-hidden="true" />
                      Next official in {cooldownLabel}
                    </span>
                  )}
                </div>
              </div>
              <Button
                type="button"
                disabled={busy}
                onClick={() => void launchDiagnostic("full")}
                className="mt-5 w-full cursor-pointer"
              >
                {busy ? "Starting..." : cooldownLabel ? "Start Practice Check-In" : "Start Official Check-In"}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </section>

            {/* Mode 2: Weak-Area Focus Drill */}
            <section className="editorial-panel flex min-w-0 flex-col justify-between border p-4 sm:p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[var(--svg-blue-ink)]">
                    <Target className="size-3.5" aria-hidden="true" />
                    Unlimited Drill
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    6 items · ~4 min
                  </span>
                </div>
                <h2 className="mt-2 font-display text-2xl text-foreground sm:text-[28px]">
                  Weak-Area Focus Drill
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[11px]">
                  {weakAxes.map((ax) => (
                    <span
                      key={ax}
                      className="border border-accent/40 bg-[var(--coral-bg)] px-2 py-0.5 text-path-accent"
                    >
                      {getAxisMeta(ax).label}
                    </span>
                  ))}
                  <span className="border border-border bg-background/60 px-2 py-0.5 text-muted-foreground">
                    Personal history
                  </span>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void launchDiagnostic("focus")}
                className="mt-5 w-full cursor-pointer"
              >
                Drill Weak Areas <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </section>

            {/* Mode 3: Topic / Axis Drill */}
            <section className="editorial-panel flex min-w-0 flex-col justify-between border p-4 sm:p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-muted-foreground">
                    <Code2 className="size-3.5" aria-hidden="true" />
                    Unlimited Drill
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {selectedAxis === "liveDebugging" ? "1 coding lab" : "6 items · ~4 min"}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-2xl text-foreground sm:text-[28px]">
                  Topic / Axis Drill
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Select topic axis">
                  {DIAGNOSTIC_AXIS_META.map((meta) => (
                    <button
                      key={meta.key}
                      type="button"
                      onClick={() => setSelectedAxis(meta.key)}
                      className={`rounded-[4px] border px-2 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                        selectedAxis === meta.key
                          ? "border-accent bg-[var(--coral-bg)] text-foreground"
                          : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {meta.shortLabel}
                    </button>
                  ))}
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void launchDiagnostic("axis", selectedAxis)}
                className="mt-5 w-full cursor-pointer"
              >
                Drill {getAxisMeta(selectedAxis).shortLabel}{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </section>
          </div>

          {/* Analytics Row: Radar Comparison + Trend Chart */}
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">
            <section className="editorial-panel min-w-0 border p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                  Skill Balance
                </h2>
                {(officialDiagnostics.length >= 2 || diagnostics.length >= 2) && (
                  <div className="inline-flex border border-border">
                    <button
                      type="button"
                      onClick={() => setCompareMode("previous")}
                      className={`px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                        compareMode === "previous"
                          ? "bg-primary text-primary-foreground"
                          : "bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      vs Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareMode("baseline")}
                      className={`px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                        compareMode === "baseline"
                          ? "bg-primary text-primary-foreground"
                          : "bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      vs First
                    </button>
                  </div>
                )}
              </div>

              {radarLatest ? (
                <DiagnosticRadarComparison
                  latest={getDiagnosticAxesObject(radarLatest)}
                  previous={radarPrevious ? getDiagnosticAxesObject(radarPrevious) : null}
                  compareLabel={compareMode === "baseline" ? "Baseline" : "Previous"}
                />
              ) : (
                <EmptyState
                  icon={Target}
                  title="No skill profile yet"
                  action={
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => void launchDiagnostic("full")}
                      className="cursor-pointer"
                    >
                      Start Check-In
                    </Button>
                  }
                  className="py-10"
                />
              )}
            </section>

            <section className="editorial-panel min-w-0 border p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="size-4 text-path-accent" aria-hidden="true" />
                  <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                    Score Trend
                  </h2>
                </div>
                <InfoTip label="Reading the trend chart" align="right">
                  Coral circles are Official check-ins used for TPO readiness. Blue diamonds are practice &amp; topic drills stored privately in your history.
                </InfoTip>
              </div>
              <DiagnosticTrendChart
                points={trendPoints}
                onSelectPoint={(id) => setExpandedHistoryId(id)}
              />
            </section>
          </div>

          {/* Smart Next Steps */}
          <section className="editorial-panel min-w-0 border p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                Smart Next Steps
              </h2>
              <span className="font-mono text-xs text-muted-foreground">
                Unsolved &amp; unverified items only
              </span>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-3">
              {/* Coding Tests */}
              <div className="border border-border/80 bg-background/40 p-3.5">
                <p className="mb-2.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                  <Terminal className="size-3.5 text-path-accent" aria-hidden="true" />
                  Coding Tests
                </p>
                {smartLinks.problems.length === 0 ? (
                  <p className="text-xs text-muted-foreground">All recommended tests solved.</p>
                ) : (
                  <div className="grid gap-2">
                    {smartLinks.problems.map((link) => (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => navigate(link.href)}
                        className="flex items-start justify-between gap-2 border border-border/75 bg-background/70 p-2.5 text-left transition-colors hover:border-accent cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {link.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                            {link.meta}
                          </p>
                        </div>
                        <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-path-accent" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Roadmap Stages */}
              <div className="border border-border/80 bg-background/40 p-3.5">
                <p className="mb-2.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                  <BookOpen className="size-3.5 text-[var(--svg-blue-ink)]" aria-hidden="true" />
                  Roadmap Stages
                </p>
                {smartLinks.stages.length === 0 ? (
                  <p className="text-xs text-muted-foreground">All stages verified.</p>
                ) : (
                  <div className="grid gap-2">
                    {smartLinks.stages.map((link) => (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => navigate(link.href)}
                        className="flex items-start justify-between gap-2 border border-border/75 bg-background/70 p-2.5 text-left transition-colors hover:border-accent cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {link.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                            {link.meta}
                          </p>
                        </div>
                        <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-path-accent" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Uncompleted Lessons */}
              <div className="border border-border/80 bg-background/40 p-3.5">
                <p className="mb-2.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                  <GraduationCap className="size-3.5 text-[var(--success-ink)]" aria-hidden="true" />
                  Course Lessons
                </p>
                {smartLinks.lessons.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No pending cohort lessons.</p>
                ) : (
                  <div className="grid gap-2">
                    {smartLinks.lessons.map((link) => (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => navigate(link.href)}
                        className="flex items-start justify-between gap-2 border border-border/75 bg-background/70 p-2.5 text-left transition-colors hover:border-accent cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {link.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                            {link.meta}
                          </p>
                        </div>
                        <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-path-accent" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Attempt History */}
          <section className="editorial-panel min-w-0 border p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="size-4 text-path-accent" aria-hidden="true" />
                <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                  Attempt History
                </h2>
              </div>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {diagnostics.length} saved
              </span>
            </div>

            {diagnostics.length === 0 ? (
              <EmptyState
                icon={History}
                title="No attempts recorded yet"
                action={
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy}
                    onClick={() => void launchDiagnostic("full")}
                    className="cursor-pointer"
                  >
                    Take First Check-In
                  </Button>
                }
                className="py-8"
              />
            ) : (
              <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-0.5">
                {diagnostics.map((att) => {
                  const isOfficial = isOfficialDiagnostic(att)
                  const delta = historyDeltaById.get(att.id) ?? null
                  const attWeak = getWeakAxesFromDiagnostic(att, 1)[0]
                  const isOpen = expandedHistoryId === att.id
                  const ms = getDiagnosticTimestampMs(att)
                  return (
                    <div key={att.id} className="border border-border/80 bg-background/45">
                      <button
                        type="button"
                        onClick={() => setExpandedHistoryId((cur) => (cur === att.id ? null : att.id))}
                        aria-expanded={isOpen}
                        className="flex w-full flex-wrap items-center justify-between gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-secondary/40 cursor-pointer"
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span
                            className={`border px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                              isOfficial
                                ? "border-accent/45 bg-[var(--coral-bg)] text-path-accent"
                                : "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]"
                            }`}
                          >
                            {getDiagnosticKindLabel(att)}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {formatShortDate(ms)}
                          </span>
                          <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                            · Weakest: {getAxisMeta(attWeak).shortLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 font-mono text-sm tabular-nums">
                          {delta !== null && (
                            <span
                              className={`text-xs font-semibold ${
                                delta > 0
                                  ? "text-[var(--success-ink)]"
                                  : delta < 0
                                    ? "text-path-accent"
                                    : "text-muted-foreground"
                              }`}
                            >
                              {delta > 0 ? `+${delta}` : delta}
                            </span>
                          )}
                          <strong className="text-foreground">{att.overallScore}%</strong>
                          {isOpen ? (
                            <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="space-y-3 border-t border-border/60 bg-secondary/20 p-3.5">
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                            {DIAGNOSTIC_AXIS_META.map((meta) => (
                              <div
                                key={meta.key}
                                className="border border-border/70 bg-background/60 px-2.5 py-2 text-center font-mono"
                              >
                                <span className="block truncate text-[11px] text-muted-foreground">
                                  {meta.shortLabel}
                                </span>
                                <span className="text-sm font-semibold text-foreground tabular-nums">
                                  {getDiagnosticAxesObject(att)[meta.key]}%
                                </span>
                              </div>
                            ))}
                          </div>

                          {att.reviewItems && att.reviewItems.length > 0 ? (
                            <ReviewList
                              items={att.reviewItems}
                              onNavigate={(href) => navigate(href)}
                            />
                          ) : (
                            <p className="border border-border/70 bg-background/50 px-3 py-2.5 font-mono text-xs text-muted-foreground">
                              Detailed question review available on new check-ins.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ─── ACTIVE RUNNER VIEW ─── */}
      {view === "active" && currentItem && (
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {/* Context & progress bar */}
          <div className="editorial-panel border p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-border bg-background/70 px-2 py-0.5 text-foreground">
                  {sessionKind === "focus"
                    ? "Weak-Area Focus"
                    : sessionKind === "axis" && focusAxes[0]
                      ? `${getAxisMeta(focusAxes[0]).label} Drill`
                      : "Smart Adaptive Check-In"}
                </span>
                {skippedRecentCount > 0 && (
                  <span className="border border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] px-2 py-0.5 text-[var(--svg-blue-ink)]">
                    {skippedRecentCount} recent skipped
                  </span>
                )}
                {signals?.priorScore !== undefined && (
                  <span className="hidden text-muted-foreground sm:inline">
                    Prior: {signals.priorScore}%
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                {DIAGNOSTIC_AXIS_META.map((m) => (
                  <span key={m.key} className="tabular-nums">
                    {m.shortLabel}: <strong className="text-foreground">{axisCounts[m.key]}</strong>
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-2.5 h-1.5 w-full bg-border/60">
              <div
                className="h-full bg-[#FA4028] transition-[width]"
                style={{
                  width: `${Math.min(100, Math.round(((stepIndex + 1) / Math.max(1, totalSteps)) * 100))}%`,
                }}
              />
            </div>
          </div>

          {currentItem.kind === "objective" ? (
            <section className="editorial-panel min-w-0 border p-5 light:!bg-secondary sm:p-7">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="border border-border bg-background/80 px-2 py-0.5 text-foreground">
                  {getAxisMeta(currentItem.axis).label}
                </span>
                <span className={`border px-2 py-0.5 ${DIFF_STYLES[currentItem.difficulty] ?? ""}`}>
                  {currentItem.difficulty}
                </span>
              </div>

              <h2 className="mt-4 text-lg font-semibold leading-snug text-foreground sm:text-xl">
                <InlineCodeText text={currentItem.prompt} />
              </h2>

              {currentItem.codeSnippet && (
                <pre className="mt-4 overflow-x-auto border border-border bg-[#040928] p-4 font-mono text-xs leading-6 text-slate-100 sm:text-sm">
                  <code>{currentItem.codeSnippet}</code>
                </pre>
              )}

              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup">
                {currentItem.options.map((opt, idx) => {
                  const selected = selectedOption === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOption(opt.id)}
                      className={`flex min-h-[54px] items-start gap-3 rounded-[4px] border p-3.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? "border-accent bg-[var(--coral-bg)]"
                          : "border-border bg-background/60 hover:border-foreground/40 light:bg-[var(--surface-card)]"
                      }`}
                    >
                      <span
                        className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center border font-mono text-xs font-bold uppercase ${
                          selected
                            ? "border-accent bg-[#FA4028] text-white"
                            : "border-border bg-secondary/40 text-muted-foreground"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-sm leading-6 text-foreground">
                        <InlineCodeText text={opt.label} />
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4">
                <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
                  Keys 1–4 select an option
                </span>
                <Button
                  type="button"
                  disabled={!selectedOption || busy}
                  onClick={() => void handleSubmitObjective()}
                  className="w-full cursor-pointer sm:w-auto sm:px-7"
                >
                  {busy
                    ? "Saving..."
                    : stepIndex + 1 >= totalSteps
                      ? "Submit & Finish"
                      : "Submit & Next"}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </section>
          ) : (
            /* Live Debugging Lab */
            <section className="grid min-w-0 grid-cols-1 gap-4">
              {/* Mobile segmented tabs */}
              <div
                className="grid grid-cols-3 border border-border lg:hidden"
                role="tablist"
                aria-label="Debug lab view"
              >
                {(["problem", "code", "output"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={mobileDebugTab === tab}
                    onClick={() => setMobileDebugTab(tab)}
                    className={`min-h-10 font-mono text-xs font-semibold uppercase cursor-pointer ${
                      mobileDebugTab === tab
                        ? "bg-primary text-primary-foreground"
                        : "bg-background text-muted-foreground"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                {/* Problem pane */}
                <div
                  className={`editorial-panel min-w-0 border p-4 light:!bg-secondary sm:p-5 ${
                    mobileDebugTab === "problem" ? "block" : "hidden lg:block"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="border border-accent/45 bg-[var(--coral-bg)] px-2 py-0.5 text-path-accent">
                      Live Debugging
                    </span>
                    <span className={`border px-2 py-0.5 ${DIFF_STYLES[currentItem.difficulty] ?? ""}`}>
                      {currentItem.difficulty}
                    </span>
                  </div>
                  <h2 className="mt-3 font-display text-2xl text-foreground sm:text-3xl">
                    {currentItem.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-6 text-foreground">
                    <InlineCodeText text={currentItem.prompt} />
                  </p>

                  <div className="mt-4 space-y-2">
                    <p className="font-mono text-xs font-semibold text-muted-foreground">
                      Sample Cases
                    </p>
                    {currentItem.sampleTestCases.map((tc) => (
                      <div
                        key={tc.id}
                        className="border border-border/80 bg-background/60 p-2.5 font-mono text-xs"
                      >
                        <p className="text-muted-foreground">{tc.label}</p>
                        <p className="mt-0.5 break-all text-foreground">
                          Expected: {JSON.stringify(tc.expected)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-path-accent hover:underline cursor-pointer"
                  >
                    <Lightbulb className="size-3.5" aria-hidden="true" />
                    {showHint ? "Hide hint" : "Show hint"}
                  </button>
                  {showHint && (
                    <p className="mt-2 border border-border bg-background/70 p-3 text-xs leading-5 text-muted-foreground">
                      <InlineCodeText text={currentItem.hint} />
                    </p>
                  )}
                </div>

                {/* Editor + Output pane */}
                <div className="flex min-w-0 flex-col gap-3">
                  <div
                    className={`editorial-panel flex min-w-0 flex-col border ${
                      mobileDebugTab === "code" ? "flex" : "hidden lg:flex"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {LANGUAGES.map((l) => (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => switchDebugLanguage(l.id)}
                            className={`rounded-[4px] border px-2 py-1 font-mono text-[11px] font-semibold cursor-pointer ${
                              debugLang === l.id
                                ? "border-accent bg-[var(--coral-bg)] text-foreground"
                                : "border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {l.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDebugCode(currentItem.buggyStarter[debugLang])}
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <RotateCcw className="size-3" aria-hidden="true" /> Reset
                      </button>
                    </div>
                    <div className="h-[340px] w-full overflow-hidden">
                      <Suspense
                        fallback={
                          <div className="flex h-full items-center justify-center font-mono text-xs text-muted-foreground">
                            Loading editor...
                          </div>
                        }
                      >
                        <CodeEditor
                          value={debugCode}
                          language={debugLang}
                          onChange={setDebugCode}
                          onRunShortcut={() => void handleRunSampleDebug()}
                          ariaLabel="Diagnostic debugging code editor"
                        />
                      </Suspense>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={debugRunning || busy}
                        onClick={() => void handleRunSampleDebug()}
                        className="cursor-pointer"
                      >
                        <Play className="size-3.5" aria-hidden="true" />
                        {debugRunning ? "Running..." : "Run Sample Tests"}
                      </Button>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => void handleFinish(true)}
                          className="cursor-pointer"
                        >
                          Skip Debug
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleFinish(false)}
                          className="cursor-pointer"
                        >
                          {busy ? "Grading..." : "Submit & Finish"}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Output panel */}
                  <div
                    className={`editorial-panel border p-3.5 ${
                      mobileDebugTab === "output" ? "block" : "hidden lg:block"
                    }`}
                  >
                    <p className="font-mono text-xs font-semibold text-muted-foreground">
                      Test Output
                    </p>
                    {!debugRunResult ? (
                      <p className="mt-2 font-mono text-xs text-muted-foreground">
                        Run sample tests to inspect output before submitting.
                      </p>
                    ) : debugRunResult.compileError ? (
                      <pre className="mt-2 overflow-x-auto border border-accent/40 bg-[var(--coral-bg)] p-2.5 font-mono text-xs text-path-accent">
                        {debugRunResult.compileError}
                      </pre>
                    ) : (
                      <div className="mt-2 space-y-1.5 font-mono text-xs">
                        <p
                          className={
                            debugRunResult.allPassed
                              ? "font-semibold text-[var(--success-ink)]"
                              : "font-semibold text-path-accent"
                          }
                        >
                          {debugRunResult.passedCount}/{debugRunResult.totalCount} sample tests passed
                        </p>
                        {debugRunResult.outcomes.map((o) => (
                          <div
                            key={o.id}
                            className={`border px-2.5 py-1.5 ${
                              o.passed
                                ? "border-emerald-500/35 bg-emerald-500/5"
                                : "border-accent/40 bg-[var(--coral-bg)]"
                            }`}
                          >
                            <span className="text-foreground">
                              {o.passed ? "✓" : "×"} {o.label}
                            </span>
                            {!o.passed && (
                              <p className="mt-0.5 break-all text-muted-foreground">
                                {o.error
                                  ? o.error
                                  : `Got ${o.actualDisplay} · Expected ${o.expectedDisplay}`}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* ─── RESULTS VIEW ─── */}
      {view === "results" && result && (
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5">
          <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[0.9fr_1.1fr]">
            <section className="editorial-panel flex min-w-0 flex-col justify-between border p-5 light:!bg-secondary sm:p-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span
                    className={`border px-2 py-0.5 font-semibold uppercase ${
                      result.mode === "official"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                        : "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]"
                    }`}
                  >
                    {result.mode === "official"
                      ? "Saved as Official TPO Score"
                      : "Saved to Personal History"}
                  </span>
                  {result.skippedRecentCount ? (
                    <span className="border border-border bg-background/70 px-2 py-0.5 text-muted-foreground">
                      {result.skippedRecentCount} recent skipped
                    </span>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap items-baseline gap-3">
                  <span className="font-display text-6xl leading-none text-foreground tabular-nums sm:text-7xl">
                    {result.overallScore}%
                  </span>
                  <span className="font-mono text-sm font-semibold text-path-accent">
                    {result.readinessBand}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <div className="border border-border/80 bg-background/60 p-3">
                    <span className="font-mono text-[11px] text-muted-foreground">Range</span>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                      {Math.max(5, result.overallScore - result.ciMargin)}–
                      {Math.min(98, result.overallScore + result.ciMargin)}%
                    </p>
                  </div>
                  <div className="border border-border/80 bg-background/60 p-3">
                    <span className="font-mono text-[11px] text-muted-foreground">Time</span>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                      {formatClock(result.elapsedSeconds)}
                    </p>
                  </div>
                  <div className="col-span-2 border border-border/80 bg-background/60 p-3 sm:col-span-1">
                    <span className="font-mono text-[11px] text-muted-foreground">Questions</span>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                      {result.questionCount}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => setView("hub")}
                  className="flex-1 cursor-pointer sm:flex-none"
                >
                  Back to Diagnostic Hub
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    const weakest = (Object.keys(result.axes) as DiagnosticAxis[]).sort(
                      (a, b) => result.axes[a] - result.axes[b],
                    )[0]
                    void launchDiagnostic("axis", weakest)
                  }}
                  className="flex-1 cursor-pointer sm:flex-none"
                >
                  Drill Weakest Axis
                </Button>
              </div>
            </section>

            <section className="editorial-panel min-w-0 border p-4 sm:p-5">
              <h2 className="mb-2 font-display text-2xl text-foreground sm:text-3xl">
                5-Axis Breakdown
              </h2>
              <DiagnosticRadarComparison
                latest={result.axes}
                previous={resultPrevAxes}
                compareLabel="Prior"
              />
            </section>
          </div>

          <section className="editorial-panel min-w-0 border p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                Question Review
              </h2>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-500">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                {result.reviewItems.filter((r) => r.correct).length}/{result.reviewItems.length} correct
              </span>
            </div>
            <ReviewList items={result.reviewItems} onNavigate={(href) => navigate(href)} />
          </section>
        </div>
      )}
    </StudentShell>
  )
}
