import { lazy, Suspense, useEffect, useRef, useState } from "react"
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Eye,
  EyeOff,
  Lightbulb,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  X,
} from "lucide-react"
import InlineCodeText from "@/components/InlineCodeText"
import { SkillRadarChart, SkillRadarPreview } from "@/components/SkillRadarChart"
import SiteFooter from "@/components/SiteFooter"
import SiteHeader from "@/components/SiteHeader"
import { InfoTip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { runSandboxedCode, type CodeRunResult, type SupportedLanguage } from "@/lib/codeRunner"
import {
  finishDiagnosticSession,
  PENDING_DIAGNOSTIC_CLAIM_KEY,
  startDiagnosticSession,
  submitDiagnosticAnswer,
  type BtechYear,
  type TargetHiringTier,
} from "@/lib/diagnosticEngine"
import type {
  DiagnosticAxisCounts,
  DiagnosticMode,
  DiagnosticResultV2,
  PublicDebugChallenge,
  PublicDiagnosticItem,
} from "@/lib/diagnosticTypes"
import { safeLocalStorageSet } from "@/lib/firestoreHelpers"

const CodeEditor = lazy(() =>
  import("@/components/CodeEditor").then((m) => ({ default: m.CodeEditor })),
)

const YEARS: BtechYear[] = ["2nd Year", "3rd Year", "Final Year"]
const TIERS: { value: TargetHiringTier; detail: string }[] = [
  {
    value: "Service / Mass Recruiter",
    detail: "TCS NQT, Infosys SP, Accenture, Cognizant GenC coding & CS rounds",
  },
  {
    value: "Product Startup / Engineering",
    detail: "Amazon, Atlassian, Flipkart, Razorpay SDE-1 coding OAs",
  },
  {
    value: "Full-Stack / AI Role",
    detail: "React/Node APIs, SQL security & Python/ML pipelines",
  },
]
const LANGUAGES: { id: SupportedLanguage; label: string }[] = [
  { id: "python", label: "Python 3" },
  { id: "javascript", label: "JavaScript" },
  { id: "cpp", label: "C++ 17" },
  { id: "java", label: "Java 17" },
]

const AXIS_LABELS: Record<string, string> = {
  problemSolving: "Problem Solving",
  complexityIntuition: "Big-O & Complexity",
  codeTracing: "Code Tracing",
  liveDebugging: "Live Debugging",
  stackCoreCs: "Stack & Core CS",
}

const FORMAT_LABELS: Record<string, string> = {
  mcq: "Pattern MCQ",
  complexity: "Big-O",
  trace: "Code Trace",
  "core-cs": "Stack / Core CS",
}

const DIFF_STYLES: Record<string, string> = {
  Easy: "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]",
  Medium: "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]",
  Hard: "border-accent/45 bg-[var(--coral-bg)] text-path-accent",
}

type Phase = "setup" | "active" | "results"
type ResultsTab = "plan" | "review"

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

export default function DiagnosticPage({ onNavigate }: { onNavigate: (href: string) => void }) {
  const { user, profile } = useAuth()
  const [phase, setPhase] = useState<Phase>("setup")
  const [btechYear, setBtechYear] = useState<BtechYear>("3rd Year")
  const [targetTier, setTargetTier] = useState<TargetHiringTier>("Product Startup / Engineering")
  const [preferredLang, setPreferredLang] = useState<SupportedLanguage>("python")

  const [sessionToken, setSessionToken] = useState("")
  const [mode, setMode] = useState<DiagnosticMode>("practice")
  const [practiceReason, setPracticeReason] = useState<string | null>(null)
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
  const [currentItem, setCurrentItem] = useState<PublicDiagnosticItem | PublicDebugChallenge | null>(null)
  const [selectedOption, setSelectedOption] = useState<string>("")
  const [busy, setBusy] = useState(false)
  const [apiError, setApiError] = useState("")
  const itemStartMsRef = useRef<number>(Date.now())

  const [debugLang, setDebugLang] = useState<SupportedLanguage>("python")
  const [debugCode, setDebugCode] = useState("")
  const [debugRunResult, setDebugRunResult] = useState<CodeRunResult | null>(null)
  const [debugRunning, setDebugRunning] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [mobileDebugTab, setMobileDebugTab] = useState<"problem" | "code" | "output">("problem")

  const [previewAxisIdx, setPreviewAxisIdx] = useState<number | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [result, setResult] = useState<DiagnosticResultV2 | null>(null)
  const [resultsTab, setResultsTab] = useState<ResultsTab>("plan")
  const [openReviewId, setOpenReviewId] = useState<string | null>(null)

  useEffect(() => {
    if (phase !== "active") return
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [phase])

  // Keyboard shortcuts 1-4 to pick options on objective items
  useEffect(() => {
    if (phase !== "active" || currentItem?.kind !== "objective") return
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
  }, [phase, currentItem])

  async function handleStart() {
    setApiError("")
    setBusy(true)
    try {
      const authToken = user ? await user.getIdToken().catch(() => undefined) : undefined
      const data = await startDiagnosticSession({
        btechYear,
        targetTier,
        language: preferredLang,
        authToken,
      })
      setSessionToken(data.sessionToken)
      setMode(data.mode)
      setPracticeReason(data.practiceReason ?? null)
      setNextOfficialAt(data.nextOfficialAt)
      setStepIndex(data.stepIndex)
      setTotalSteps(data.totalSteps)
      setAxisCounts(data.axisCounts)
      setCurrentItem(data.item)
      setSelectedOption("")
      setDebugLang(preferredLang)
      setDebugRunResult(null)
      setShowHint(false)
      setElapsedSeconds(0)
      setResult(null)
      setResultsTab("plan")
      itemStartMsRef.current = Date.now()
      setPhase("active")
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Could not start diagnostic.")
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
      setCurrentItem(data.item)
      setSelectedOption("")
      itemStartMsRef.current = Date.now()

      if (data.item.kind === "debug") {
        setDebugLang(preferredLang)
        setDebugCode(data.item.buggyStarter[preferredLang])
        setDebugRunResult(null)
        setShowHint(false)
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

  async function handleFinish(skipDebug = false) {
    setApiError("")
    setBusy(true)
    try {
      const graded = await finishDiagnosticSession({
        sessionToken,
        debugLanguage: debugLang,
        debugCode,
        skipDebug,
      })
      setResult(graded)
      setPhase("results")
      if (graded.claimToken) {
        safeLocalStorageSet(PENDING_DIAGNOSTIC_CLAIM_KEY, graded.claimToken)
      }
      const firstMissed = graded.reviewItems.find((i) => !i.correct)
      setOpenReviewId(firstMissed?.id ?? graded.reviewItems[0]?.id ?? null)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Could not grade diagnostic.")
    } finally {
      setBusy(false)
    }
  }

  const cooldownLabel = formatCooldown(nextOfficialAt)

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader mode="app" activePath="/diagnostic" onNavigate={onNavigate} />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-5 pt-24 pb-16 sm:px-8 lg:px-10">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-4">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="font-display text-4xl leading-none tracking-tight text-foreground sm:text-5xl">
              Adaptive <em className="hero-em not-italic">Diagnostic</em>
            </h1>
            <span className="border border-border/80 bg-secondary/40 px-2 py-0.5 font-mono text-xs text-muted-foreground">
              12 items · ~8 min · Adaptive
            </span>
            {phase === "active" && (
              <span
                className={`border px-2 py-0.5 font-mono text-xs font-semibold uppercase ${mode === "official"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                  : "border-accent/45 bg-[var(--coral-bg)] text-path-accent"
                  }`}
              >
                {mode === "official" ? "Official" : "Practice Mode"}
              </span>
            )}
            <InfoTip label="How adaptive scoring works">
              Questions adjust to your level across 5 skills. Your score range shows where your true readiness sits after 12 questions. Official runs save automatically with a 24-hour retake gap.
            </InfoTip>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {phase === "active" ? (
              <div className="flex items-center gap-2.5 font-mono text-sm tabular-nums">
                <span className="inline-flex items-center gap-1.5 border border-border bg-secondary/40 px-3 py-1.5 text-foreground">
                  <Timer className="size-3.5 text-path-accent" aria-hidden="true" />
                  {formatClock(elapsedSeconds)}
                </span>
                <span className="border border-border bg-background px-3 py-1.5 text-muted-foreground">
                  <strong className="text-foreground">{stepIndex + 1}</strong> / {totalSteps}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("/demo/student")}
                  className="rounded-[4px] border border-border px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-accent hover:text-foreground cursor-pointer"
                >
                  Demo Portal
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(user ? "/portal/assessments" : "/login?next=%2Fportal%2Fassessments")}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-border px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-path-accent cursor-pointer"
                >
                  Coding Tests <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </header>

        {apiError && (
          <div
            role="alert"
            className="mb-5 border border-accent/50 bg-[var(--coral-bg)] px-4 py-3 text-sm text-foreground"
          >
            {apiError}
          </div>
        )}

        {/* ─── PHASE 1: SETUP ─── */}
        {phase === "setup" && (
          <div className="space-y-4">
            {user && profile?.role === "student" && (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] px-4 py-2.5 text-sm">
                <span className="font-medium text-foreground">
                  Track trends, drill weak areas &amp; review past check-ins in your portal
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate("/portal/diagnostic")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-[var(--coral-fill)] hover:text-white cursor-pointer"
                >
                  Open Personalized Hub <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          <div className="grid min-w-0 gap-5 xl:min-h-[calc(100svh-12.5rem)] xl:grid-cols-[1.22fr_0.78fr] xl:items-stretch">
            <section className="editorial-panel flex min-w-0 flex-col justify-between border p-6 light:!bg-secondary sm:p-9">
              <div className="flex flex-1 flex-col justify-center gap-7 sm:gap-8 xl:gap-10">
                <div>
                  <p className="text-[15px] font-semibold text-foreground sm:text-base">
                    1. B.Tech Year
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3" role="radiogroup" aria-label="B.Tech year">
                    {YEARS.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setBtechYear(yr)}
                        className={`min-h-11 whitespace-nowrap rounded-[4px] border px-1.5 py-3 text-xs font-medium transition-colors cursor-pointer sm:px-4 sm:py-3.5 sm:text-base ${btechYear === yr
                          ? "border-accent bg-[var(--coral-bg)] text-foreground"
                          : "border-border bg-background/50 text-muted-foreground hover:border-foreground/40 hover:text-foreground light:bg-[var(--surface-card)]"
                          }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[15px] font-semibold text-foreground sm:text-base">
                    2. Target Track
                  </p>
                  <div className="mt-3 grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Target hiring tier">
                    {TIERS.map((tier) => (
                      <button
                        key={tier.value}
                        type="button"
                        onClick={() => setTargetTier(tier.value)}
                        className={`flex min-h-[128px] flex-col rounded-[4px] border p-4 text-left transition-colors cursor-pointer sm:p-5 xl:min-h-[148px] xl:p-6 ${targetTier === tier.value
                          ? "border-accent bg-[var(--coral-bg)]"
                          : "border-border bg-background/50 hover:border-foreground/40 light:bg-[var(--surface-card)]"
                          }`}
                      >
                        <p className="text-[15px] font-semibold leading-6 text-foreground sm:text-base">
                          {tier.value}
                        </p>
                        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                          {tier.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[15px] font-semibold text-foreground sm:text-base">
                    3. Coding Language
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-label="Preferred coding language">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => setPreferredLang(lang.id)}
                        className={`rounded-[4px] border px-3 py-3 font-mono text-sm font-semibold transition-colors cursor-pointer ${preferredLang === lang.id
                          ? "border-accent bg-[var(--coral-bg)] text-foreground"
                          : "border-border bg-background/50 text-muted-foreground hover:text-foreground light:bg-[var(--surface-card)]"
                          }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-6">
                <span className="font-mono text-xs text-muted-foreground sm:text-sm">
                  {user ? "Signed-in run auto-saves if eligible" : "Open run · Sign in after to claim"}
                </span>
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStart()}
                  className="w-full cursor-pointer px-5 py-3.5 text-base sm:w-auto sm:px-8"
                >
                  {busy ? "Starting..." : "Start Adaptive Diagnostic"}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </section>

            <aside className="flex h-full min-w-0 flex-col gap-4">
              <section className="editorial-panel flex min-w-0 flex-1 flex-col justify-between border p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-foreground">5 Axes Scored</h2>
                  <span className="font-mono text-xs text-muted-foreground">Adaptive · Score Range</span>
                </div>
                <SkillRadarPreview
                  activeAxisIdx={previewAxisIdx}
                  onHoverAxis={setPreviewAxisIdx}
                />
                <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium">
                  {[
                    { label: "Patterns", icon: Target },
                    { label: "Big-O", icon: Sparkles },
                    { label: "Trace", icon: Eye },
                    { label: "Debug", icon: Code2 },
                    { label: "Stack", icon: ShieldCheck },
                  ].map(({ label, icon: Icon }, idx) => {
                    const isHot = previewAxisIdx === idx
                    return (
                      <button
                        key={label}
                        type="button"
                        onMouseEnter={() => setPreviewAxisIdx(idx)}
                        onMouseLeave={() => setPreviewAxisIdx(null)}
                        onFocus={() => setPreviewAxisIdx(idx)}
                        onBlur={() => setPreviewAxisIdx(null)}
                        className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 transition-colors cursor-pointer ${isHot
                          ? "border-[var(--svg-blue)] bg-[var(--svg-blue-soft)] text-foreground"
                          : "border-border/70 bg-background/45 text-foreground hover:border-accent"
                          }`}
                      >
                        <Icon className="size-3.5 shrink-0 text-path-accent" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    )
                  })}
                </div>
              </section>

              <section className="editorial-panel min-w-0 border p-5 sm:p-6">
                <h2 className="text-base font-semibold text-foreground">Bands</h2>
                <div className="mt-3 grid grid-cols-3 gap-2.5 font-mono text-xs tabular-nums sm:text-sm">
                  <div className="border border-border/70 bg-background/50 p-3">
                    <p className="font-semibold text-path-accent">0–49</p>
                    <p className="mt-0.5 text-muted-foreground">Foundation</p>
                  </div>
                  <div className="border border-border/70 bg-background/50 p-3">
                    <p className="font-semibold text-[var(--svg-blue-ink)]">50–79</p>
                    <p className="mt-0.5 text-muted-foreground">OA Ready</p>
                  </div>
                  <div className="border border-border/70 bg-background/50 p-3">
                    <p className="font-semibold text-[var(--success-ink)]">80–100</p>
                    <p className="mt-0.5 text-muted-foreground">Product</p>
                  </div>
                </div>
              </section>
            </aside>
          </div>
          </div>
        )}

        {/* ─── PHASE 2: ACTIVE ADAPTIVE FLOW ─── */}
        {phase === "active" && currentItem && (
          <section className="editorial-panel flex min-w-0 flex-col border md:min-h-[calc(100svh-12.5rem)]">
            {mode === "practice" && (cooldownLabel || practiceReason) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-accent/35 bg-[var(--coral-bg)] px-5 py-2.5 font-mono text-xs text-foreground sm:text-sm">
                <span>
                  {practiceReason === "admin_not_configured"
                    ? "Practice Mode — score saving is temporarily unavailable"
                    : practiceReason === "unverified_email"
                      ? "Practice Mode — verify your email to save scores"
                      : practiceReason === "auth_error"
                        ? "Practice Mode — sign out and sign in again to save"
                        : "Practice Mode — unrecorded run"}
                </span>
                {cooldownLabel && (
                  <span className="tabular-nums">Next official save in {cooldownLabel}</span>
                )}
              </div>
            )}

            {/* 12-segment progress rail */}
            <div className="grid shrink-0 grid-cols-12 border-b border-border/80">
              {Array.from({ length: totalSteps }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-2 transition-colors ${idx < stepIndex
                    ? "bg-emerald-500"
                    : idx === stepIndex
                      ? "bg-[#FA4028]"
                      : "bg-border/40"
                    }`}
                />
              ))}
            </div>

            {/* Compact Axis Coverage Chips */}
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/80 bg-background/40 px-5 py-3 font-mono text-xs tabular-nums sm:text-[13px]">
              {(["problemSolving", "complexityIntuition", "codeTracing", "stackCoreCs", "liveDebugging"] as const).map(
                (ax) => {
                  const isActiveAxis = currentItem.axis === ax
                  return (
                    <span
                      key={ax}
                      className={`border px-2.5 py-1 ${isActiveAxis
                        ? "border-accent bg-[var(--coral-bg)] font-semibold text-foreground"
                        : "border-border/70 text-muted-foreground"
                        }`}
                    >
                      {AXIS_LABELS[ax]} {axisCounts[ax]}
                    </span>
                  )
                },
              )}
            </div>

            {/* Objective Item (MCQ / Big-O / Code Trace / Core CS) */}
            {currentItem.kind === "objective" && (
              <div className="flex flex-1 flex-col justify-between gap-8 p-6 sm:p-10">
                <div className="grid gap-6 sm:gap-7">
                  <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs sm:text-[13px]">
                    <span className="border border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] px-2.5 py-1 text-[var(--svg-blue-ink)]">
                      {FORMAT_LABELS[currentItem.format] ?? currentItem.format}
                    </span>
                    <span className={`border px-2.5 py-1 font-semibold ${DIFF_STYLES[currentItem.difficulty]}`}>
                      {currentItem.difficulty}
                    </span>
                    {FORMAT_LABELS[currentItem.format]?.replace(/\s*\/\s*/g, " ") !==
                      AXIS_LABELS[currentItem.axis]?.replace(/\s*&\s*/g, " ") && (
                        <span className="text-muted-foreground">{AXIS_LABELS[currentItem.axis]}</span>
                      )}
                  </div>

                  <h2 className="max-w-4xl text-xl font-medium leading-8 text-foreground sm:text-2xl sm:leading-9 lg:text-[26px] lg:leading-[1.42]">
                    <InlineCodeText text={currentItem.prompt} />
                  </h2>

                  {currentItem.codeSnippet && (
                    <pre className="overflow-x-auto border border-border/80 bg-[var(--terminal-surface)] p-5 font-mono text-sm leading-7 text-[var(--terminal-ink)] sm:text-[15px]">
                      {currentItem.codeSnippet}
                    </pre>
                  )}

                  <div className="grid gap-3.5 sm:grid-cols-2" role="radiogroup" aria-label="Answer options">
                    {currentItem.options.map((opt, idx) => {
                      const chosen = selectedOption === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={chosen}
                          onClick={() => setSelectedOption(opt.id)}
                          className={`flex min-h-[76px] items-start gap-3.5 rounded-[4px] border p-5 text-left text-[15px] leading-6 transition-colors cursor-pointer sm:text-base sm:leading-7 ${chosen
                            ? "border-accent bg-[var(--coral-bg)] text-foreground"
                            : "border-border bg-background/60 text-foreground/95 hover:border-foreground/50"
                            }`}
                        >
                          <span
                            className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[3px] border font-mono text-sm font-semibold uppercase ${chosen
                              ? "border-accent bg-[var(--coral-fill)] text-white"
                              : "border-border text-muted-foreground"
                              }`}
                          >
                            {idx + 1}
                          </span>
                          <span>
                            <InlineCodeText text={opt.label} />
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-6">
                  <span className="font-mono text-xs text-muted-foreground sm:text-sm">
                    Press 1–4 to select
                  </span>
                  <Button
                    type="button"
                    disabled={!selectedOption || busy}
                    onClick={() => void handleSubmitObjective()}
                    className="cursor-pointer px-7 py-3 text-base"
                  >
                    {busy ? "Adapting..." : stepIndex === 10 ? "Next: Live Coding" : "Next Question"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 12: Live Coding Task (Segmented tabs on <1024px, side-by-side split on lg+) */}
            {currentItem.kind === "debug" && (
              <div className="flex min-w-0 flex-1 flex-col">
                <div
                  role="tablist"
                  aria-label="Live coding workspace view"
                  className="grid shrink-0 grid-cols-3 border-b border-border/80 bg-secondary/40 p-1 lg:hidden"
                >
                  {(
                    [
                      { id: "problem", label: "Problem" },
                      { id: "code", label: "Code" },
                      {
                        id: "output",
                        label: debugRunResult
                          ? `Output (${debugRunResult.passedCount}/${debugRunResult.totalCount})`
                          : "Output",
                      },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={mobileDebugTab === t.id}
                      onClick={() => setMobileDebugTab(t.id)}
                      className={`min-h-10 rounded-[3px] px-2 text-xs font-semibold transition-colors cursor-pointer ${mobileDebugTab === t.id
                        ? "bg-[var(--coral-fill)] text-white"
                        : "text-muted-foreground hover:text-foreground"
                        }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="grid min-w-0 flex-1 lg:grid-cols-[0.9fr_1.1fr]">
                  {/* Left Pane: Light-blue wash in light mode matching landing page */}
                  <div
                    className={`${mobileDebugTab === "code" ? "hidden" : "flex"} min-w-0 flex-col justify-between gap-5 border-b border-border/80 bg-background/40 p-4 light:bg-secondary sm:p-7 lg:flex lg:min-h-[500px] lg:border-b-0 lg:border-r`}
                  >
                    <div className="grid min-w-0 gap-4">
                      <div className={`${mobileDebugTab === "output" ? "hidden lg:grid" : "grid"} gap-4`}>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs sm:text-[13px]">
                          <span className="border border-accent/45 bg-[var(--coral-bg)] px-2.5 py-1 font-semibold text-path-accent">
                            Step 12 · Live Coding
                          </span>
                          <span className={`border px-2.5 py-1 font-semibold ${DIFF_STYLES[currentItem.difficulty]}`}>
                            {currentItem.difficulty}
                          </span>
                        </div>

                        <h2 className="font-display text-3xl text-foreground sm:text-4xl">{currentItem.title}</h2>
                        <p className="text-[15px] leading-7 text-foreground/95">
                          <InlineCodeText text={currentItem.prompt} />
                        </p>

                        <div className="border border-border/80 bg-[var(--surface-card)]">
                          <button
                            type="button"
                            onClick={() => setShowHint((h) => !h)}
                            className="flex min-h-10 w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-foreground cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Lightbulb className="size-3.5 text-path-accent" aria-hidden="true" />
                              Hint
                            </span>
                            {showHint ? (
                              <EyeOff className="size-3.5 text-muted-foreground" aria-hidden="true" />
                            ) : (
                              <Eye className="size-3.5 text-muted-foreground" aria-hidden="true" />
                            )}
                          </button>
                          {showHint && (
                            <div className="border-t border-border/70 px-3.5 py-2.5 text-xs leading-5 text-foreground/90">
                              <InlineCodeText text={currentItem.hint} />
                            </div>
                          )}
                        </div>
                      </div>

                      <div
                        className={`${mobileDebugTab === "problem" ? "hidden lg:grid" : "grid"} gap-1.5`}
                        aria-live="polite"
                      >
                        {currentItem.sampleTestCases.map((tc) => {
                          const oc = debugRunResult?.outcomes.find((o) => o.id === tc.id)
                          return (
                            <div
                              key={tc.id}
                              className={`flex items-center justify-between gap-2 border px-3 py-2 font-mono text-xs ${!oc
                                ? "border-border/80 bg-[var(--surface-card)] text-muted-foreground"
                                : oc.passed
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-foreground"
                                  : "border-accent/45 bg-[var(--coral-bg)] text-foreground"
                                }`}
                            >
                              <span className="min-w-0 truncate">{tc.label}</span>
                              <span className="shrink-0 font-semibold">
                                {!oc ? (
                                  "READY"
                                ) : oc.passed ? (
                                  <Check className="size-3.5 text-[var(--success-ink)]" aria-hidden="true" />
                                ) : (
                                  <X className="size-3.5 text-path-accent" aria-hidden="true" />
                                )}
                              </span>
                            </div>
                          )
                        })}
                        {debugRunResult?.compileError && (
                          <pre className="whitespace-pre-wrap break-words border border-accent/50 bg-[var(--coral-bg)] p-2.5 font-mono text-xs text-foreground">
                            {debugRunResult.compileError}
                          </pre>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleFinish(true)}
                        className="min-h-10 font-mono text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        Skip debug →
                      </button>
                      <Button
                        type="button"
                        variant="accent"
                        disabled={busy}
                        onClick={() => void handleFinish(false)}
                        className="cursor-pointer"
                      >
                        {busy ? "Grading..." : "Finish & Grade"}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {/* Right Pane: CodeMirror 6 Editor */}
                  <div
                    className={`${mobileDebugTab === "code" ? "flex" : "hidden"} min-h-[420px] min-w-0 flex-col bg-background lg:flex`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 px-3 py-2">
                      <div className="inline-flex flex-wrap rounded-[4px] border border-border p-0.5" role="group" aria-label="Debug language">
                        {LANGUAGES.map((l) => (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => switchDebugLanguage(l.id)}
                            className={`min-h-9 rounded-[3px] px-2.5 py-1 font-mono text-xs font-medium cursor-pointer sm:min-h-0 ${debugLang === l.id
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground"
                              }`}
                          >
                            {l.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => switchDebugLanguage(debugLang)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-[4px] border border-border px-2.5 py-1 font-mono text-xs text-muted-foreground hover:text-foreground cursor-pointer sm:min-h-0"
                        >
                          <RotateCcw className="size-3" aria-hidden="true" /> Reset
                        </button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={debugRunning}
                          onClick={() => void handleRunSampleDebug()}
                          className="cursor-pointer"
                        >
                          <Play className="size-3.5" aria-hidden="true" />
                          {debugRunning ? "Running..." : "Run Sample"}
                        </Button>
                      </div>
                    </div>
                    <div className="flex min-h-[340px] flex-1 flex-col p-2">
                      <Suspense
                        fallback={
                          <div className="flex flex-1 items-center justify-center border border-border/80 bg-[var(--terminal-surface)] font-mono text-xs text-muted-foreground">
                            Loading editor...
                          </div>
                        }
                      >
                        <CodeEditor
                          value={debugCode}
                          language={debugLang}
                          onChange={setDebugCode}
                          ariaLabel="Diagnostic debugging code editor"
                          onRunShortcut={() => void handleRunSampleDebug()}
                        />
                      </Suspense>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ─── PHASE 3: RESULTS + 5-AXIS RADAR + QUESTION REVIEW ─── */}
        {phase === "results" && result && (
          <div className="grid min-w-0 gap-5 xl:min-h-[calc(100svh-12.5rem)] xl:grid-cols-[1.02fr_0.98fr] xl:items-stretch">
            <section className="editorial-panel flex min-w-0 flex-col justify-between border p-5 light:!bg-secondary sm:p-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-5xl leading-[0.95] tracking-tight text-foreground sm:text-6xl">
                        <em className="hero-em not-italic">{result.readinessBand}</em>
                      </h2>
                      <span
                        className={`border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase ${result.persisted
                          ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                          : "border-border bg-secondary/40 text-muted-foreground"
                          }`}
                      >
                        {result.persisted
                          ? "Saved"
                          : result.claimToken
                            ? "Not saved yet"
                            : "Practice Run"}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                      {result.btechYear} · {result.targetTier} · {formatClock(result.elapsedSeconds)} · {result.questionCount} items
                    </p>
                  </div>

                  <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:items-center sm:gap-3">
                    <div className="min-w-0 border border-border bg-background/60 px-3 py-2.5 text-right light:bg-[var(--surface-card)] sm:px-4">
                      <p className="font-mono text-xs text-muted-foreground">Your Score</p>
                      <p className="mt-0.5 font-display text-3xl leading-none text-foreground tabular-nums sm:text-[42px]">
                        {result.overallScore}
                        <span className="font-mono text-xs text-muted-foreground sm:text-sm">/100</span>
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                        Range {Math.max(5, result.overallScore - result.ciMargin)}–{Math.min(98, result.overallScore + result.ciMargin)}
                      </p>
                    </div>
                    <div className="min-w-0 border border-border bg-background/60 px-3 py-2.5 text-right light:bg-[var(--surface-card)] sm:px-4">
                      <p className="font-mono text-xs text-muted-foreground">Est. Prep Time</p>
                      <p className="mt-0.5 font-display text-3xl leading-none text-[var(--svg-blue-ink)] tabular-nums sm:text-[42px]">
                        {result.estimatedWeeksToReady === 0
                          ? "Ready"
                          : `${result.estimatedWeeksToReady} ${result.estimatedWeeksToReady === 1 ? "wk" : "wks"}`}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                        {result.estimatedWeeksToReady === 0 ? "Target reached" : "To reach target"}
                      </p>
                    </div>
                  </div>
                </div>

                {result.debugGraderStatus === "degraded" && (
                  <p className="mt-3 border border-accent/40 bg-[var(--coral-bg)] px-3 py-2 font-mono text-xs text-foreground">
                    Live debug grader was temporarily unavailable — excluded from score without penalty.
                  </p>
                )}

                <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1.08fr)_minmax(240px,0.92fr)] md:items-center">
                  <SkillRadarChart
                    axes={result.axes}
                    overallScore={result.overallScore}
                    ciMargin={result.ciMargin}
                  />

                  <div className="grid gap-2.5">
                    {(Object.keys(result.axes) as Array<keyof typeof result.axes>).map((key) => {
                      const val = result.axes[key]
                      return (
                        <div key={key} className="border border-border/80 bg-background/50 p-2.5 light:bg-[var(--surface-card)]">
                          <div className="flex items-center justify-between font-mono text-xs">
                            <span className="text-foreground">{AXIS_LABELS[key]}</span>
                            <strong className="text-path-accent tabular-nums">{val}%</strong>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full bg-border/50">
                            <div
                              className={
                                val >= 75
                                  ? "h-full bg-emerald-500"
                                  : val >= 50
                                    ? "h-full bg-[#1D8CFF]"
                                    : "h-full bg-[#FA4028]"
                              }
                              style={{ width: `${val}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-border/80 pt-4">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                  Based on {result.questionCount} adaptive questions
                  <InfoTip label="About your score range">
                    Because this is a short 12-question check, your likely score sits between{" "}
                    {Math.max(5, result.overallScore - result.ciMargin)} and{" "}
                    {Math.min(98, result.overallScore + result.ciMargin)}.
                  </InfoTip>
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleStart()}
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-border px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Retake
                  </button>
                  <Button
                    type="button"
                    onClick={() =>
                      onNavigate(user ? "/portal/assessments" : "/register?next=%2Fportal")
                    }
                    className="cursor-pointer px-5"
                  >
                    {user ? "Open Coding Tests" : "Sign In to Save Score"}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </section>

            {/* Right Panel: Study Plan | Question Review (always locked to exact left card height on desktop, scrolls internally) */}
            <div className="relative min-w-0">
              <section className="editorial-panel flex min-h-0 min-w-0 flex-col border p-5 sm:p-7 xl:absolute xl:inset-0">
                <div
                  className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border/80 pb-3"
                  role="tablist"
                  aria-label="Diagnostic results sections"
                >
                  {[
                    { id: "plan" as ResultsTab, label: "Next 3 Stages" },
                    {
                      id: "review" as ResultsTab,
                      label: `Question Review (${result.reviewItems.filter((r) => r.correct).length}/${result.reviewItems.length})`,
                    },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={resultsTab === t.id}
                      onClick={() => setResultsTab(t.id)}
                      className={`min-h-10 rounded-[4px] border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer sm:px-3.5 sm:text-sm ${resultsTab === t.id
                        ? "border-accent bg-[var(--coral-bg)] text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {resultsTab === "plan" ? (
                  <div className="mt-4 grid min-h-0 flex-1 content-stretch gap-3 overflow-y-auto pr-1">
                    {result.studyPlan.map((step) => (
                      <a
                        key={step.href}
                        href={step.href}
                        onClick={(e) => {
                          e.preventDefault()
                          onNavigate(step.href)
                        }}
                        className="group flex flex-col justify-center border border-border/80 bg-background/50 p-5 transition-colors hover:border-accent"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="font-mono text-xs font-semibold text-path-accent">
                              {step.priority}
                            </span>
                            <h3 className="mt-1 text-base font-semibold text-foreground group-hover:text-path-accent">
                              {step.title}
                            </h3>
                            <p className="mt-1 text-sm leading-6 text-muted-foreground">
                              {step.reason}
                            </p>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-medium text-foreground">
                            Open <ArrowUpRight className="size-3.5" aria-hidden="true" />
                          </span>
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 grid max-h-[540px] min-h-0 flex-1 content-start gap-2 overflow-y-auto pr-1.5 xl:max-h-none">
                    {result.reviewItems.map((item, idx) => {
                      const isOpen = openReviewId === item.id
                      return (
                        <div key={item.id} className="border border-border/80 bg-background/50">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenReviewId(isOpen ? null : item.id)}
                            className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs cursor-pointer"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              {item.correct ? (
                                <CheckCircle2 className="size-4 shrink-0 text-[var(--success-ink)]" aria-hidden="true" />
                              ) : (
                                <X className="size-4 shrink-0 text-path-accent" aria-hidden="true" />
                              )}
                              <span className="font-mono text-muted-foreground">#{idx + 1}</span>
                              <span className="truncate font-semibold text-foreground">
                                {item.conceptLabel}
                              </span>
                              <span className={`hidden shrink-0 border px-1.5 py-0.5 font-mono text-[11px] sm:inline-block ${DIFF_STYLES[item.difficulty]}`}>
                                {item.difficulty}
                              </span>
                            </div>
                            {isOpen ? (
                              <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                            )}
                          </button>
                          {isOpen && (
                            <div className="grid gap-2 border-t border-border/70 px-3.5 py-3 text-xs leading-5">
                              <p className="font-medium text-foreground">
                                <InlineCodeText text={item.prompt} />
                              </p>
                              <div className="grid gap-1 font-mono">
                                <p className={item.correct ? "text-[var(--success-ink)]" : "text-path-accent"}>
                                  Yours: {item.selectedLabel}
                                </p>
                                {!item.correct && (
                                  <p className="text-[var(--success-ink)]">
                                    Expected: {item.correctLabel}
                                  </p>
                                )}
                              </div>
                              <p className="text-muted-foreground">
                                <InlineCodeText text={item.explanation} />
                              </p>
                              <button
                                type="button"
                                onClick={() => onNavigate(item.href)}
                                className="inline-flex w-fit items-center gap-1 font-mono font-semibold text-path-accent hover:underline cursor-pointer"
                              >
                                Revise Topic <ArrowUpRight className="size-3" aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </main>

      <SiteFooter mode="app" onNavigate={onNavigate} />
    </div>
  )
}
