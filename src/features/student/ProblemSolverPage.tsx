import { lazy, Suspense, useEffect, useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eye,
  EyeOff,
  History,
  Lightbulb,
  Lock,
  Moon,
  Play,
  RotateCcw,
  Send,
  Sun,
  Timer,
  X,
} from "lucide-react"
import InlineCodeText from "@/components/InlineCodeText"
import { EmptyState } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { useTheme } from "@/context/ThemeContext"
import { useStudentData } from "@/features/student/StudentDataContext"
import { runSandboxedCode, type CodeRunResult, type SupportedLanguage } from "@/lib/codeRunner"
import { getSubmissionMillis } from "@/lib/codingActivity"
import { safeLocalStorageGet, safeLocalStorageSet } from "@/lib/firestoreHelpers"
import { oaRecordToProblem } from "@/lib/lmsContent"
import { OA_PROBLEMS, type OaProblem } from "@/lib/oaEngine"

const CodeEditor = lazy(() =>
  import("@/components/CodeEditor").then((m) => ({ default: m.CodeEditor })),
)

const LANGUAGES: { id: SupportedLanguage; label: string }[] = [
  { id: "python", label: "Python 3" },
  { id: "cpp", label: "C++ 17" },
  { id: "java", label: "Java 17" },
  { id: "javascript", label: "JavaScript" },
]

const DIFF_STYLES: Record<OaProblem["difficulty"], string> = {
  Easy: "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]",
  Medium: "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]",
  Hard: "border-accent/45 bg-[var(--coral-bg)] text-path-accent",
}

type LeftTab = "description" | "hints" | "submissions"
type MobilePane = "problem" | "code" | "output"

function draftKey(problemId: string, lang: SupportedLanguage): string {
  return `smk_oa_draft_${problemId}_${lang}`
}

function formatTimer(secs: number): string {
  const mins = Math.floor(secs / 60)
  const rem = secs % 60
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`
}

function formatTimestamp(ts: unknown): string {
  const ms = getSubmissionMillis(ts)
  if (!ms) return "Just now"
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function ProblemSolverPage() {
  const { problemId = "" } = useParams<{ problemId: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { oaProblems, oaSubmissions } = useStudentData()

  const problemBank = useMemo(() => {
    const live = oaProblems.map((record) => oaRecordToProblem(record))
    const seen = new Set(live.map((p) => p.id))
    return [...live, ...OA_PROBLEMS.filter((p) => !seen.has(p.id))]
  }, [oaProblems])

  const problemIndex = useMemo(
    () => problemBank.findIndex((p) => p.id === problemId),
    [problemBank, problemId],
  )
  const problem = problemIndex >= 0 ? problemBank[problemIndex] : undefined
  const prevProblem = problemIndex > 0 ? problemBank[problemIndex - 1] : undefined
  const nextProblem =
    problemIndex >= 0 && problemIndex < problemBank.length - 1
      ? problemBank[problemIndex + 1]
      : undefined

  const [language, setLanguage] = useState<SupportedLanguage>("python")
  const [code, setCode] = useState<string>("")
  const [draftSaved, setDraftSaved] = useState(false)
  const [leftTab, setLeftTab] = useState<LeftTab>("description")
  const [mobilePane, setMobilePane] = useState<MobilePane>("problem")
  const [revealedHints, setRevealedHints] = useState<Set<number>>(() => new Set())
  const [activeCaseIdx, setActiveCaseIdx] = useState<number>(0)
  const [secondsLeft, setSecondsLeft] = useState<number>(1800)
  const [timerRunning, setTimerRunning] = useState<boolean>(false)
  const [running, setRunning] = useState<boolean>(false)
  const [runMode, setRunMode] = useState<"sample" | "submit" | null>(null)
  const [result, setResult] = useState<CodeRunResult | null>(null)

  // Hydrate code & state whenever active problem or language changes
  useEffect(() => {
    if (!problem) return
    const saved = safeLocalStorageGet(draftKey(problem.id, language))
    setCode(saved !== null ? saved : problem.starterCode[language])
    setDraftSaved(saved !== null)
    setResult(null)
    setRunMode(null)
    setActiveCaseIdx(0)
  }, [problem?.id, language]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!problem) return
    setSecondsLeft(problem.durationMinutes * 60)
    setTimerRunning(false)
    setRevealedHints(new Set())
    setLeftTab("description")
  }, [problem?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => window.clearInterval(id)
  }, [timerRunning, secondsLeft])

  const problemHistory = useMemo(
    () =>
      oaSubmissions
        .filter((s) => s.problemId === problemId)
        .sort((a, b) => getSubmissionMillis(b.submittedAt) - getSubmissionMillis(a.submittedAt)),
    [oaSubmissions, problemId],
  )

  function handleCodeChange(nextVal: string) {
    setCode(nextVal)
    if (!problem) return
    safeLocalStorageSet(draftKey(problem.id, language), nextVal)
    setDraftSaved(true)
  }

  function handleReset() {
    if (!problem) return
    const starter = problem.starterCode[language]
    setCode(starter)
    safeLocalStorageSet(draftKey(problem.id, language), starter)
    setDraftSaved(false)
    setResult(null)
    setRunMode(null)
  }

  function toggleHint(idx: number) {
    setRevealedHints((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  async function execute(mode: "sample" | "submit") {
    if (!problem) return
    if (!code.trim()) {
      setResult({
        language,
        engineLabel: "SMK Browser Sandbox",
        passedCount: 0,
        totalCount: 0,
        allPassed: false,
        totalRuntimeMs: 0,
        compileError: "Write a solution before running tests.",
        outcomes: [],
      })
      return
    }
    setRunning(true)
    setRunMode(mode)
    setMobilePane("code")
    if (!timerRunning) setTimerRunning(true)

    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobilePane("output")
    }
    const suite =
      mode === "sample"
        ? problem.testCases.filter((tc) => !tc.hidden)
        : problem.testCases

    try {
      const authToken = await user?.getIdToken().catch(() => undefined)

      if (mode === "submit") {
        if (!authToken) {
          setResult({
            language,
            engineLabel: "Server Grader",
            passedCount: 0,
            totalCount: suite.length,
            allPassed: false,
            totalRuntimeMs: 0,
            compileError: "Sign in with a verified account to submit for official grading.",
            outcomes: [],
          })
          return
        }

        const serverRes = await fetch("/api/oa/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            assessmentId: problem.assessmentId,
            problemId: problem.id,
            language,
            code,
          }),
        })
        const ct = serverRes.headers.get("content-type") || ""
        const payload = ct.includes("application/json")
          ? ((await serverRes.json()) as Partial<CodeRunResult> & { error?: string })
          : null
        if (!serverRes.ok || !payload || typeof payload.passedCount !== "number" || !Array.isArray(payload.outcomes)) {
          setResult({
            language,
            engineLabel: "Server Grader",
            passedCount: 0,
            totalCount: suite.length,
            allPassed: false,
            totalRuntimeMs: 0,
            compileError: payload?.error || `Server grading failed (HTTP ${serverRes.status}). Please retry.`,
            outcomes: [],
          })
          return
        }
        setResult(payload as CodeRunResult)
        return
      }

      const res = await runSandboxedCode({
        language,
        code,
        functionName: problem.functionNames[language],
        testCases: suite,
        authToken,
      })
      setResult(res)
    } catch (err) {
      setResult({
        language,
        engineLabel: "SMK Browser Sandbox",
        passedCount: 0,
        totalCount: suite.length,
        allPassed: false,
        totalRuntimeMs: 0,
        compileError: err instanceof Error ? err.message : "Execution failed.",
        outcomes: [],
      })
    } finally {
      setRunning(false)
    }
  }

  if (!problem) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-5 text-foreground">
        <EmptyState
          icon={Code2}
          title="Problem not found"
          action={
            <Button
              type="button"
              size="sm"
              onClick={() => navigate("/portal/assessments")}
              className="cursor-pointer"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to Problems
            </Button>
          }
        />
      </div>
    )
  }

  const displayedSuite =
    runMode === "sample"
      ? problem.testCases.filter((tc) => !tc.hidden)
      : problem.testCases
  const safeCaseIdx = Math.min(activeCaseIdx, Math.max(0, displayedSuite.length - 1))
  const activeCase = displayedSuite[safeCaseIdx]
  const activeOutcome = activeCase
    ? result?.outcomes.find((o) => o.id === activeCase.id)
    : undefined
  const sampleCases = problem.testCases.filter((tc) => !tc.hidden)
  const displayOrder = problem.order ?? problemIndex + 1

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      {/* Compact Single-Row Focus Header */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-[var(--surface-toolbar)] px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate("/portal/assessments")}
            className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-border px-2.5 py-1.5 font-mono text-xs font-medium text-foreground hover:border-accent hover:text-path-accent cursor-pointer"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Problems</span>
          </button>

          <div className="flex min-w-0 items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              #{displayOrder}
            </span>
            <h1 className="truncate font-display text-xl leading-none text-foreground sm:text-2xl">
              {problem.title}
            </h1>
            <span
              className={`hidden shrink-0 border px-2 py-0.5 font-mono text-[11px] font-semibold md:inline-block ${DIFF_STYLES[problem.difficulty]}`}
            >
              {problem.difficulty}
            </span>
          </div>

          <div className="hidden items-center gap-1 sm:flex">
            <button
              type="button"
              disabled={!prevProblem}
              onClick={() => prevProblem && navigate(`/portal/assessments/${prevProblem.id}`)}
              aria-label="Previous problem"
              className="rounded-[4px] border border-border p-1 text-muted-foreground hover:border-accent hover:text-foreground disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!nextProblem}
              onClick={() => nextProblem && navigate(`/portal/assessments/${nextProblem.id}`)}
              aria-label="Next problem"
              className="rounded-[4px] border border-border p-1 text-muted-foreground hover:border-accent hover:text-foreground disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            aria-label={timerRunning ? "Pause timer" : "Start timer"}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[4px] border border-border bg-background/70 px-2 py-1 font-mono text-xs tabular-nums text-foreground hover:border-accent sm:px-2.5 sm:py-1.5 cursor-pointer"
          >
            <Timer className={`size-3.5 ${timerRunning ? "text-path-accent" : "text-muted-foreground"}`} aria-hidden="true" />
            {formatTimer(secondsLeft)}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-[4px] border border-border p-1.5 text-muted-foreground hover:border-accent hover:text-foreground cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={running}
            onClick={() => void execute("sample")}
            className="cursor-pointer"
          >
            <Play className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{running && runMode === "sample" ? "Running..." : "Run"}</span>
          </Button>

          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={running}
            onClick={() => void execute("submit")}
            className="cursor-pointer"
          >
            <Send className="size-3.5" aria-hidden="true" />
            {running && runMode === "submit" ? "Grading..." : "Submit"}
          </Button>
        </div>
      </header>

      {/* Mobile / Tablet Segmented Workspace Tabs (<1024px) */}
      <div
        className="grid shrink-0 grid-cols-3 border-b border-border/80 bg-background/80 lg:hidden"
        role="tablist"
        aria-label="Workspace view"
      >
        {(
          [
            { id: "problem", label: "Problem" },
            { id: "code", label: "Code" },
            {
              id: "output",
              label: result && !result.compileError
                ? `Output (${result.passedCount}/${result.totalCount})`
                : "Output",
            },
          ] as { id: MobilePane; label: string }[]
        ).map((pane) => (
          <button
            key={pane.id}
            type="button"
            role="tab"
            aria-selected={mobilePane === pane.id}
            onClick={() => setMobilePane(pane.id)}
            className={`min-h-11 truncate border-b-2 px-2 py-2 font-mono text-xs font-semibold uppercase transition-colors cursor-pointer ${
              mobilePane === pane.id
                ? "border-accent text-foreground"
                : "border-transparent text-muted-foreground"
            }`}
          >
            {pane.label}
          </button>
        ))}
      </div>

      {/* Main Split Workspace */}
      <main className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* Left Pane: Description / Hints / Submissions */}
        <section
          className={`min-h-0 min-w-0 flex-col border-border/80 bg-background/40 light:bg-secondary lg:border-r ${
            mobilePane === "problem" ? "flex" : "hidden lg:flex"
          }`}
        >
          <div
            className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border/80 px-3 py-2"
            role="tablist"
            aria-label="Problem tabs"
          >
            {(
              [
                { id: "description", label: "Description", icon: Code2 },
                { id: "hints", label: "Hints", icon: Lightbulb },
                {
                  id: "submissions",
                  label: `Submissions${problemHistory.length > 0 ? ` (${problemHistory.length})` : ""}`,
                  icon: History,
                },
              ] as { id: LeftTab; label: string; icon: typeof Code2 }[]
            ).map((t) => {
              const Icon = t.icon
              const active = leftTab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLeftTab(t.id)}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer sm:min-h-8 ${
                    active
                      ? "border-accent bg-[var(--coral-bg)] text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="size-3.5 text-path-accent" aria-hidden="true" />
                  {t.label}
                </button>
              )
            })}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
            {leftTab === "description" && (
              <div className="grid gap-5">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                  <span className={`border px-2 py-0.5 font-semibold md:hidden ${DIFF_STYLES[problem.difficulty]}`}>
                    {problem.difficulty}
                  </span>
                  <span className="border border-border bg-secondary/40 px-2 py-0.5 text-foreground">
                    {problem.tier === "Product Engineering" ? "Product Core" : problem.tier}
                  </span>
                  <span className="border border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] px-2 py-0.5 text-[var(--svg-blue-ink)]">
                    {problem.pattern}
                  </span>
                  {problem.companyStyle
                    .split("/")
                    .map((c) => c.trim())
                    .filter(Boolean)
                    .map((comp) => (
                      <span
                        key={comp}
                        className="border border-border/70 bg-background/70 light:bg-[var(--surface-card)] px-2 py-0.5 text-muted-foreground"
                      >
                        {comp}
                      </span>
                    ))}
                </div>

                <p className="text-sm leading-7 text-foreground/95">
                  <InlineCodeText text={problem.statement} />
                </p>

                {sampleCases.length > 0 && (
                  <div className="grid gap-2.5">
                    {sampleCases.map((tc, i) => (
                      <div
                        key={tc.id}
                        className="border border-border/80 bg-[var(--surface-card)] p-3 font-mono text-xs"
                      >
                        <p className="font-semibold text-path-accent">Example {i + 1}</p>
                        <div className="mt-1.5 grid gap-1 text-foreground/90">
                          <p className="break-words">
                            <span className="text-muted-foreground">Input: </span>
                            {tc.args.map((a) => JSON.stringify(a)).join(", ")}
                          </p>
                          <p className="break-words">
                            <span className="text-muted-foreground">Output: </span>
                            {JSON.stringify(tc.expected)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="border-t border-border/80 pt-4">
                  <p className="font-mono text-xs font-semibold text-muted-foreground">
                    Constraints
                  </p>
                  <ul className="mt-2 grid gap-1 font-mono text-xs text-foreground/90">
                    {problem.constraints.map((c) => (
                      <li key={c} className="border-l-2 border-border pl-2.5">
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border border-border/80 bg-secondary/30 light:bg-[var(--surface-card)] px-3.5 py-2.5 font-mono text-xs">
                  <span className="text-foreground">
                    Target: <strong className="text-path-accent">{problem.optimalTime}</strong> time ·{" "}
                    <strong className="text-path-accent">{problem.optimalSpace}</strong> space
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/programs/${problem.roadmapSlug}#${problem.roadmapStageId}`)
                    }
                    className="inline-flex items-center gap-1 font-medium text-foreground hover:text-path-accent cursor-pointer"
                  >
                    Revise {problem.roadmapTopicLabel}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>

                {runMode === "submit" && problem.complexityNotes && (
                  <div className="border border-emerald-500/35 bg-emerald-500/5 p-3.5 text-sm">
                    <p className="font-mono text-xs font-semibold text-[var(--success-ink)]">
                      Optimal Approach Note
                    </p>
                    <p className="mt-1 text-foreground/90">
                      <InlineCodeText text={problem.complexityNotes} />
                    </p>
                  </div>
                )}
              </div>
            )}

            {leftTab === "hints" && (
              <div className="grid gap-3">
                {problem.hints.map((hint, idx) => {
                  const open = revealedHints.has(idx)
                  return (
                    <div
                      key={idx}
                      className="border border-border/80 bg-[var(--surface-card)]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleHint(idx)}
                        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-foreground hover:bg-background/40 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Lightbulb className="size-4 text-path-accent" aria-hidden="true" />
                          Hint {idx + 1}
                        </span>
                        {open ? (
                          <EyeOff className="size-4 text-muted-foreground" aria-hidden="true" />
                        ) : (
                          <Eye className="size-4 text-muted-foreground" aria-hidden="true" />
                        )}
                      </button>
                      {open && (
                        <div className="border-t border-border/70 px-4 py-3 text-sm leading-6 text-foreground/90">
                          <InlineCodeText text={hint} />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {leftTab === "submissions" && (
              <div className="grid gap-2.5">
                {problemHistory.length === 0 ? (
                  <EmptyState
                    icon={History}
                    title="No submissions yet"
                    action={
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setMobilePane("code")}
                        className="cursor-pointer"
                      >
                        Write Solution
                      </Button>
                    }
                  />
                ) : (
                  problemHistory.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-wrap items-center justify-between gap-3 border border-border/80 bg-[var(--surface-card)] px-3.5 py-3 text-xs font-mono"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`font-semibold uppercase ${
                              sub.status === "passed"
                                ? "text-[var(--success-ink)]"
                                : sub.status === "partial"
                                  ? "text-[var(--svg-blue-ink)]"
                                  : "text-path-accent"
                            }`}
                          >
                            {sub.status}
                          </span>
                          <span className="text-foreground tabular-nums">
                            {sub.passedCount}/{sub.totalCount} cases
                          </span>
                          <span className="border border-border px-1.5 py-0.5 text-muted-foreground">
                            {sub.language}
                          </span>
                        </div>
                        <p className="mt-1 text-muted-foreground tabular-nums">
                          {sub.runtimeMs} ms · {formatTimestamp(sub.submittedAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLanguage(sub.language)
                          setCode(sub.sourceCode)
                          safeLocalStorageSet(draftKey(problem.id, sub.language), sub.sourceCode)
                          setDraftSaved(true)
                          setMobilePane("code")
                        }}
                        className="rounded-[4px] border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:border-accent hover:text-path-accent cursor-pointer"
                      >
                        Load Code
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right Pane: CodeMirror Editor + Test Console */}
        <section
          className={`min-h-0 min-w-0 flex-col bg-background ${
            mobilePane === "code" || mobilePane === "output" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Editor Toolbar */}
          <div className={`${mobilePane === "output" ? "hidden lg:flex" : "flex"} shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/80 px-3 py-2`}>
            <div
              className="inline-flex flex-wrap rounded-[4px] border border-border p-0.5"
              role="group"
              aria-label="Choose language"
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLanguage(l.id)}
                  className={`min-h-9 rounded-[3px] px-2.5 py-1 font-mono text-xs font-medium transition-colors cursor-pointer sm:min-h-0 ${
                    language === l.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              {draftSaved && (
                <span className="hidden text-muted-foreground sm:inline">Draft saved</span>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-[4px] border border-border px-2.5 py-1 text-muted-foreground hover:border-accent hover:text-foreground cursor-pointer"
              >
                <RotateCcw className="size-3" aria-hidden="true" /> Reset
              </button>
            </div>
          </div>

          {/* CodeMirror 6 Host */}
          <div className={`${mobilePane === "output" ? "hidden lg:flex" : "flex"} min-h-[260px] flex-1 flex-col p-2`}>
            <Suspense
              fallback={
                <div className="flex flex-1 items-center justify-center border border-border/80 bg-[var(--terminal-surface)] font-mono text-xs text-muted-foreground">
                  Loading editor...
                </div>
              }
            >
              <CodeEditor
                value={code}
                language={language}
                onChange={handleCodeChange}
                ariaLabel={`${problem.title} code editor`}
                onRunShortcut={() => void execute("sample")}
              />
            </Suspense>
          </div>

          {/* Test Cases Console */}
          <div
            className={`${mobilePane === "code" ? "hidden lg:flex" : "flex"} min-h-0 flex-1 flex-col border-t border-border/80 bg-[var(--surface-card)] lg:flex-none lg:shrink-0`}
            aria-live="polite"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 px-3 py-2 font-mono text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">Test Cases</span>
                {result && !result.compileError && (
                  <span
                    className={`font-semibold tabular-nums ${
                      result.allPassed ? "text-[var(--success-ink)]" : "text-path-accent"
                    }`}
                  >
                    {result.passedCount}/{result.totalCount} passed
                  </span>
                )}
              </div>
              <span className="text-muted-foreground tabular-nums">
                {result ? `${result.engineLabel} · ${result.totalRuntimeMs} ms` : "Ctrl/Cmd + Enter to run"}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-3 lg:max-h-[200px] lg:flex-none">
              {result?.compileError ? (
                <pre className="whitespace-pre-wrap break-words border border-accent/50 bg-[var(--coral-bg)] p-3 font-mono text-xs text-foreground">
                  {result.compileError}
                </pre>
              ) : (
                <div className="grid gap-2.5">
                  <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Test cases">
                    {displayedSuite.map((tc, idx) => {
                      const oc = result?.outcomes.find((o) => o.id === tc.id)
                      const isActive = idx === safeCaseIdx
                      return (
                        <button
                          key={tc.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveCaseIdx(idx)}
                          className={`inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1 font-mono text-xs transition-colors cursor-pointer ${
                            isActive
                              ? "border-accent bg-[var(--coral-bg)] text-foreground"
                              : "border-border/80 bg-background/60 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {oc ? (
                            oc.passed ? (
                              <Check className="size-3 text-[var(--success-ink)]" aria-hidden="true" />
                            ) : (
                              <X className="size-3 text-path-accent" aria-hidden="true" />
                            )
                          ) : tc.hidden ? (
                            <Lock className="size-3" aria-hidden="true" />
                          ) : null}
                          {tc.hidden ? `Hidden ${idx + 1}` : `Case ${idx + 1}`}
                        </button>
                      )
                    })}
                  </div>

                  {activeCase && (
                    <div className="grid gap-1.5 border border-border/80 bg-background/60 p-3 font-mono text-xs">
                      {activeCase.hidden ? (
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                            <Lock className="size-3.5" aria-hidden="true" />
                            Hidden edge test case
                          </span>
                          <span
                            className={`font-semibold ${
                              !activeOutcome
                                ? "text-muted-foreground"
                                : activeOutcome.passed
                                  ? "text-[var(--success-ink)]"
                                  : "text-path-accent"
                            }`}
                          >
                            {!activeOutcome
                              ? "READY"
                              : activeOutcome.passed
                                ? "PASSED"
                                : "FAILED"}
                          </span>
                        </div>
                      ) : (
                        <>
                          <p className="break-words">
                            <span className="text-muted-foreground">Input: </span>
                            <span className="text-foreground">
                              {activeCase.args.map((a) => JSON.stringify(a)).join(", ")}
                            </span>
                          </p>
                          <p className="break-words">
                            <span className="text-muted-foreground">Expected: </span>
                            <span className="text-foreground">
                              {JSON.stringify(activeCase.expected)}
                            </span>
                          </p>
                          {activeOutcome && (
                            <p className="break-words">
                              <span className="text-muted-foreground">Output: </span>
                              <span
                                className={
                                  activeOutcome.passed
                                    ? "font-semibold text-[var(--success-ink)]"
                                    : "font-semibold text-path-accent"
                                }
                              >
                                {activeOutcome.error || activeOutcome.actualDisplay}
                              </span>
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
