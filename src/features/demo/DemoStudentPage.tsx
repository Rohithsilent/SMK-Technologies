import { useMemo, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  ExternalLink,
  GraduationCap,
  Play,
  RotateCcw,
  Terminal,
  X,
} from "lucide-react"
import { ActivityHeatmap } from "@/components/ActivityHeatmap"
import { MarkdownRenderer } from "@/components/MarkdownRenderer"
import { KpiStrip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { programs } from "@/data/roadmaps"
import {
  DEMO_CERTIFICATES,
  DEMO_CODING_PROBLEMS,
  DEMO_DAILY_ACTIVITY,
  DEMO_LESSONS,
  DEMO_SCHEDULED_OAS,
  DEMO_STUDENT_LC_ASSIGNMENTS,
  DEMO_TRACK_PROGRESS_PCT,
  DEMO_UPCOMING_SESSIONS,
} from "@/features/demo/demoFixtures"
import { DemoShell } from "@/features/demo/DemoShell"
import { runSandboxedCode, type CodeRunResult } from "@/lib/codeRunner"
import { computeStreaksFromActivity } from "@/lib/codingActivity"
import { lessonTestCases } from "@/lib/lmsContent"

type DemoStudentTab = "overview" | "coding" | "learn" | "leetcode"
type LcFilter = "all" | "pending" | "verified"

export function DemoStudentPage() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [tab, setTab] = useState<DemoStudentTab>("overview")
  const [selectedLessonId, setSelectedLessonId] = useState(DEMO_LESSONS[0]?.id ?? "")
  const activeLesson = useMemo(
    () => DEMO_LESSONS.find((l) => l.id === selectedLessonId) ?? DEMO_LESSONS[0],
    [selectedLessonId],
  )
  const [code, setCode] = useState(activeLesson?.starterCode ?? "")
  const [running, setRunning] = useState(false)
  const [runResult, setRunResult] = useState<CodeRunResult | null>(null)
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set())
  const visibleSessions = DEMO_UPCOMING_SESSIONS.slice(0, 3)
  const [checkedInIds, setCheckedInIds] = useState<Set<string>>(
    () => new Set(visibleSessions.filter((s) => s.initiallyPresent).map((s) => s.id)),
  )
  const [verifiedLcIds, setVerifiedLcIds] = useState<Set<string>>(
    () => new Set(DEMO_STUDENT_LC_ASSIGNMENTS.filter((i) => i.initialVerified).map((i) => i.id)),
  )
  const [lcFilter, setLcFilter] = useState<LcFilter>("all")

  const attendancePct = Math.round((checkedInIds.size / visibleSessions.length) * 100)
  const totalTopicsAllTracks = useMemo(
    () => programs.reduce((acc, p) => acc + p.stages.reduce((sAcc, s) => sAcc + s.topics.length, 0), 0),
    [],
  )
  const completedTopicsEstimate = useMemo(
    () =>
      programs.reduce((acc, p) => {
        const count = p.stages.reduce((sAcc, s) => sAcc + s.topics.length, 0)
        return acc + Math.round((count * (DEMO_TRACK_PROGRESS_PCT[p.slug] ?? 30)) / 100)
      }, 0),
    [],
  )

  const demoActivityMeta = useMemo(
    () => computeStreaksFromActivity(DEMO_DAILY_ACTIVITY, "2026-12-29"),
    [],
  )
  const demoTotalSubmissions = useMemo(
    () => Object.values(DEMO_DAILY_ACTIVITY).reduce((sum, v) => sum + v, 0),
    [],
  )

  const filteredLc = useMemo(() => {
    if (lcFilter === "pending") return DEMO_STUDENT_LC_ASSIGNMENTS.filter((i) => !verifiedLcIds.has(i.id))
    if (lcFilter === "verified") return DEMO_STUDENT_LC_ASSIGNMENTS.filter((i) => verifiedLcIds.has(i.id))
    return DEMO_STUDENT_LC_ASSIGNMENTS
  }, [lcFilter, verifiedLcIds])

  const activeTests = activeLesson ? lessonTestCases(activeLesson) : []

  function toggleLcVerified(id: string) {
    setVerifiedLcIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleRun() {
    if (!activeLesson) return
    setRunning(true)
    try {
      const res = await runSandboxedCode({
        language: activeLesson.starterLanguage ?? "python",
        code,
        functionName: activeLesson.functionName || "solve",
        testCases: activeTests,
      })
      setRunResult(res)
      if (res.allPassed) {
        setCompletedIds((prev) => new Set(prev).add(activeLesson.id))
      }
    } catch (err) {
      setRunResult({
        language: activeLesson.starterLanguage ?? "python",
        engineLabel: "SMK Browser Sandbox",
        passedCount: 0,
        totalCount: activeTests.length,
        allPassed: false,
        totalRuntimeMs: 0,
        compileError: err instanceof Error ? err.message : "Sandbox execution error.",
        outcomes: [],
      })
    } finally {
      setRunning(false)
    }
  }

  return (
    <DemoShell
      activePath={pathname}
      title={
        <>
          Student Portal <em className="hero-em not-italic">Preview</em>
        </>
      }
      headerActions={
        <Button type="button" size="sm" onClick={() => navigate("/register")} className="cursor-pointer">
          Create Student Account <ArrowRight className="size-3.5" aria-hidden="true" />
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap gap-2 border-b border-border/80 pb-3" role="tablist" aria-label="Student demo views">
        {[
          { id: "overview" as DemoStudentTab, label: "Overview", icon: Terminal },
          { id: "coding" as DemoStudentTab, label: "Coding Tests", icon: Code2 },
          { id: "learn" as DemoStudentTab, label: "Interactive Lessons", icon: GraduationCap },
          { id: "leetcode" as DemoStudentTab, label: "LeetCode Tracker", icon: CheckCircle2 },
        ].map((item) => {
          const Icon = item.icon
          const selected = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-[4px] border px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                selected
                  ? "border-accent bg-[var(--coral-bg)] text-foreground"
                  : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="size-3.5 text-path-accent" aria-hidden="true" />
              {item.label}
            </button>
          )
        })}
      </div>

      {tab === "overview" && (
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <KpiStrip
            items={[
              { label: "Diagnostic", value: "84%", tone: "emerald" },
              {
                label: "Topics Verified",
                value: `${completedTopicsEstimate + completedIds.size}/${totalTopicsAllTracks}`,
                tone: "blue",
              },
              {
                label: "LeetCode Synced",
                value: `${verifiedLcIds.size}/${DEMO_STUDENT_LC_ASSIGNMENTS.length}`,
                tone: "accent",
              },
              { label: "Attendance", value: `${attendancePct}%`, tone: attendancePct >= 66 ? "emerald" : "accent" },
            ]}
          />

          <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="editorial-panel min-w-0 border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-2.5">
                <h2 className="font-display text-xl text-foreground">Batch Sessions</h2>
                <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                  {checkedInIds.size}/{visibleSessions.length} present
                </span>
              </div>
              <div className="mt-2.5 grid min-w-0 grid-cols-1 gap-2">
                {visibleSessions.map((sess) => {
                  const marked = checkedInIds.has(sess.id)
                  return (
                    <div
                      key={sess.id}
                      className="flex min-w-0 flex-wrap items-center justify-between gap-2 border border-border/80 bg-background/50 px-3 py-2.5 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-semibold text-foreground sm:truncate">{sess.title}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {sess.sessionDate} · {sess.checkInCode}
                        </p>
                      </div>
                      {marked ? (
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold text-[var(--success-ink)]">
                          <CheckCircle2 className="size-3.5" aria-hidden="true" /> PRESENT
                        </span>
                      ) : (
                        <Button
                          type="button"
                          size="xs"
                          className="shrink-0 cursor-pointer"
                          onClick={() => setCheckedInIds((prev) => new Set(prev).add(sess.id))}
                        >
                          Check In
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="editorial-panel min-w-0 border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-2.5">
                <h2 className="font-display text-xl text-foreground">OAs &amp; Credentials</h2>
                <span className="shrink-0 font-mono text-xs text-path-accent">SAMPLE</span>
              </div>
              <div className="mt-2.5 grid min-w-0 grid-cols-1 gap-2">
                {DEMO_SCHEDULED_OAS.map((oa) => (
                  <div
                    key={oa.id}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 border border-border/80 bg-background/50 px-3 py-2.5 text-sm sm:flex-nowrap"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{oa.title}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {oa.tier} · {oa.durationMinutes} min
                      </p>
                    </div>
                    <Button type="button" variant="outline" size="xs" className="shrink-0 whitespace-nowrap" onClick={() => setTab("learn")}>
                      Open Lab
                    </Button>
                  </div>
                ))}
                {DEMO_CERTIFICATES.map((cert) => (
                  <div
                    key={cert.id}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 border border-emerald-500/35 bg-emerald-500/5 px-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{cert.programTitle}</p>
                      <p className="break-all font-mono text-xs text-[var(--success-ink)]">{cert.id}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/demo/transcript/${cert.studentHandle}`)}
                      className="inline-flex min-h-9 shrink-0 items-center gap-1 font-mono text-xs font-semibold text-[var(--success-ink)] hover:underline cursor-pointer"
                    >
                      <Award className="size-3.5" aria-hidden="true" /> View
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="editorial-panel min-w-0 border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-2.5">
                <h2 className="font-display text-xl text-foreground">Track Progress</h2>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">{programs.length} tracks</span>
              </div>
              <div className="mt-2.5 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                {programs.map((prog) => {
                  const topicCount = prog.stages.reduce((acc, s) => acc + s.topics.length, 0)
                  const pct = DEMO_TRACK_PROGRESS_PCT[prog.slug] ?? 30
                  return (
                    <button
                      key={prog.slug}
                      type="button"
                      onClick={() => navigate(`/programs/${prog.slug}`)}
                      className="block min-w-0 w-full border border-border/80 bg-background/50 p-2.5 text-left transition-colors hover:border-accent cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="min-w-0 truncate font-semibold text-foreground">{prog.shortName}</span>
                        <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                          {pct}% · {topicCount}t
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full bg-border/45">
                        <div
                          className={pct >= 75 ? "h-full bg-emerald-500" : "h-full bg-[var(--svg-blue)]"}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="editorial-panel min-w-0 border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-2.5">
                <h2 className="font-display text-xl text-foreground">LeetCode Queue</h2>
                <button
                  type="button"
                  onClick={() => setTab("leetcode")}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 font-mono text-xs font-medium text-path-accent hover:underline cursor-pointer"
                >
                  All {DEMO_STUDENT_LC_ASSIGNMENTS.length} <ArrowRight className="size-3" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-2.5 grid min-w-0 grid-cols-1 gap-2">
                {DEMO_STUDENT_LC_ASSIGNMENTS.slice(0, 3).map((item) => {
                  const isDone = verifiedLcIds.has(item.id)
                  return (
                    <div
                      key={item.id}
                      className="flex min-w-0 items-center justify-between gap-2 border border-border/80 bg-background/50 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-foreground">{item.title}</p>
                        <p className="font-mono text-muted-foreground">{item.difficulty}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleLcVerified(item.id)}
                        className={`min-h-9 shrink-0 rounded-[4px] border px-2.5 py-1 font-mono font-semibold cursor-pointer ${
                          isDone
                            ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                            : "border-border bg-background text-muted-foreground hover:border-accent"
                        }`}
                      >
                        {isDone ? "VERIFIED" : "Mark Solved"}
                      </button>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === "coding" && (
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <ActivityHeatmap
            dailyActivity={DEMO_DAILY_ACTIVITY}
            totalSubmissions={demoTotalSubmissions}
            activeDays={demoActivityMeta.activeDays}
            currentStreak={demoActivityMeta.currentStreak}
            longestStreak={demoActivityMeta.longestStreak}
            solvedByDifficulty={{ easy: 14, medium: 11, hard: 3 }}
            totalByDifficulty={{ easy: 24, medium: 31, hard: 5 }}
            sampleLabel="SAMPLE DATA"
            referenceDay="2026-12-29"
          />

          {/* Mobile Cards (<768px) */}
          <div className="grid gap-2.5 md:hidden">
            {DEMO_CODING_PROBLEMS.map((p) => (
              <article key={p.id} className="editorial-panel flex flex-col gap-2 border p-3.5 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {p.status === "solved" ? (
                      <CheckCircle2 className="size-4 shrink-0 text-[var(--success-ink)]" aria-label="Solved" />
                    ) : p.status === "attempted" ? (
                      <Clock className="size-4 shrink-0 text-[var(--svg-blue-ink)]" aria-label="Attempted" />
                    ) : (
                      <Circle className="size-4 shrink-0 text-muted-foreground/40" aria-label="Unsolved" />
                    )}
                    <span className="truncate font-semibold text-foreground">{p.title}</span>
                  </div>
                  <span
                    className={`shrink-0 border px-2 py-0.5 font-mono text-[11px] font-semibold ${
                      p.difficulty === "Easy"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                        : p.difficulty === "Medium"
                          ? "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]"
                          : "border-accent/45 bg-[var(--coral-bg)] text-path-accent"
                    }`}
                  >
                    {p.difficulty}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {p.pattern} · {p.tier}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate("/register")}
                    className="inline-flex min-h-10 items-center gap-1 rounded-[4px] border border-border px-3 font-mono text-xs text-foreground hover:border-accent hover:text-path-accent cursor-pointer"
                  >
                    Solve <ArrowRight className="size-3" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          <section className="editorial-panel hidden min-w-0 max-w-full overflow-x-auto border md:block" aria-label="Sample coding problems">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="border-b border-border/80 bg-background/60 font-mono text-[11px] uppercase text-muted-foreground">
                <tr>
                  <th className="w-12 px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Problem</th>
                  <th className="px-3 py-2.5 font-medium">Pattern</th>
                  <th className="px-3 py-2.5 font-medium">Tier</th>
                  <th className="w-24 px-3 py-2.5 font-medium">Level</th>
                  <th className="px-3 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {DEMO_CODING_PROBLEMS.map((p) => (
                  <tr key={p.id} className="hover:bg-background/60">
                    <td className="px-3 py-2.5">
                      {p.status === "solved" ? (
                        <CheckCircle2 className="size-4 text-[var(--success-ink)]" aria-label="Solved" />
                      ) : p.status === "attempted" ? (
                        <Clock className="size-4 text-[var(--svg-blue-ink)]" aria-label="Attempted" />
                      ) : (
                        <Circle className="size-4 text-muted-foreground/40" aria-label="Unsolved" />
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-foreground">{p.title}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{p.pattern}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{p.tier}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-block border px-2 py-0.5 font-mono text-[11px] font-semibold ${
                          p.difficulty === "Easy"
                            ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                            : p.difficulty === "Medium"
                              ? "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]"
                              : "border-accent/45 bg-[var(--coral-bg)] text-path-accent"
                        }`}
                      >
                        {p.difficulty}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => navigate("/register")}
                        className="inline-flex items-center gap-1 rounded-[4px] border border-border px-2.5 py-1 font-mono text-xs text-foreground hover:border-accent hover:text-path-accent cursor-pointer"
                      >
                        Solve <ArrowRight className="size-3" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {tab === "learn" && activeLesson && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[220px_minmax(0,1fr)_minmax(0,1.05fr)]">
          <aside className="flex min-w-0 flex-col gap-2">
            {DEMO_LESSONS.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => {
                  setSelectedLessonId(lesson.id)
                  setCode(lesson.starterCode ?? "")
                  setRunResult(null)
                }}
                className={`editorial-panel border p-3 text-left transition-colors cursor-pointer ${
                  lesson.id === activeLesson.id
                    ? "border-accent bg-[var(--coral-bg)]"
                    : "hover:border-foreground/40"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-path-accent">{lesson.programSlug}</span>
                  {completedIds.has(lesson.id) && (
                    <span className="font-semibold text-[var(--success-ink)]">DONE</span>
                  )}
                </div>
                <p className="mt-1 text-sm font-semibold text-foreground">{lesson.title}</p>
              </button>
            ))}
          </aside>

          <section className="editorial-panel min-w-0 border p-4">
            <h2 className="font-display text-2xl leading-tight text-foreground">{activeLesson.title}</h2>
            <div className="mt-3 min-w-0 overflow-x-auto">
              <MarkdownRenderer content={activeLesson.markdownBody ?? ""} />
            </div>
          </section>

          <section className="editorial-panel flex min-h-[420px] min-w-0 flex-col justify-between border">
            <div className="flex flex-1 flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 px-4 py-2.5">
                <span className="font-mono text-xs font-semibold uppercase text-foreground">
                  {activeLesson.starterLanguage ?? "python"}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCode(activeLesson.starterCode ?? "")
                      setRunResult(null)
                    }}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-border px-2.5 py-1 font-mono text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <RotateCcw className="size-3" aria-hidden="true" /> Reset
                  </button>
                  <Button
                    type="button"
                    variant="accent"
                    size="xs"
                    disabled={running}
                    onClick={() => void handleRun()}
                    className="cursor-pointer"
                  >
                    <Play className="size-3" aria-hidden="true" /> {running ? "Running..." : "Run Code"}
                  </Button>
                </div>
              </div>
              <textarea
                id="demo-student-code-editor"
                name="demoCode"
                aria-label="Demo code editor"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
                className="min-h-[240px] flex-1 resize-none bg-[var(--terminal-surface)] p-4 font-mono text-sm leading-6 text-[var(--terminal-ink)] outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
              />
            </div>

            <div className="border-t border-border/80 p-3 font-mono text-xs" aria-live="polite">
              {runResult?.compileError ? (
                <p className="border border-accent/50 bg-[var(--coral-bg)] p-2 text-foreground">
                  {runResult.compileError}
                </p>
              ) : (
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {activeTests.map((tc) => {
                    const outcome = runResult?.outcomes.find((o) => o.id === tc.id)
                    return (
                      <div
                        key={tc.id}
                        className={`flex items-center justify-between gap-2 border px-2.5 py-1.5 ${
                          !outcome
                            ? "border-border/75 bg-background/45 text-muted-foreground"
                            : outcome.passed
                              ? "border-emerald-500/40 bg-emerald-500/10 text-foreground"
                              : "border-accent/45 bg-[var(--coral-bg)] text-foreground"
                        }`}
                      >
                        <span className="truncate">{tc.label}</span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
                          {!outcome ? (
                            "READY"
                          ) : outcome.passed ? (
                            <>
                              <Check className="size-3 text-[var(--success-ink)]" aria-hidden="true" /> PASS
                            </>
                          ) : (
                            <>
                              <X className="size-3 text-path-accent" aria-hidden="true" /> FAIL
                            </>
                          )}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === "leetcode" && (
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <KpiStrip
            items={[
              { label: "Assigned", value: DEMO_STUDENT_LC_ASSIGNMENTS.length },
              { label: "Verified", value: verifiedLcIds.size, tone: "emerald" },
              { label: "Pending", value: DEMO_STUDENT_LC_ASSIGNMENTS.length - verifiedLcIds.size, tone: "accent" },
              {
                label: "Completion",
                value: `${Math.round((verifiedLcIds.size / DEMO_STUDENT_LC_ASSIGNMENTS.length) * 100)}%`,
                tone: "blue",
              },
            ]}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-[4px] border border-border p-0.5" role="group" aria-label="Filter assigned LeetCode problems">
              {(["all", "pending", "verified"] as LcFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setLcFilter(f)}
                  className={`rounded-[3px] px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    lcFilter === f
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              Demo bio-verified sync toggle
            </span>
          </div>

          <div className="editorial-panel divide-y divide-border/70 border">
            {filteredLc.map((item) => {
              const isDone = verifiedLcIds.has(item.id)
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                    <span
                      className={`border px-1.5 py-0.5 font-mono text-xs font-semibold ${
                        item.difficulty === "Easy"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                          : item.difficulty === "Medium"
                            ? "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]"
                            : "border-accent/45 bg-[var(--coral-bg)] text-path-accent"
                      }`}
                    >
                      {item.difficulty}
                    </span>
                    <span className="truncate font-semibold text-foreground">{item.title}</span>
                    <span className="font-mono text-xs text-muted-foreground">· {item.dueDate}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleLcVerified(item.id)}
                      className={`inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                        isDone
                          ? "border-emerald-500/45 bg-emerald-500/10 text-[var(--success-ink)]"
                          : "border-border bg-background text-foreground hover:border-accent hover:text-path-accent"
                      }`}
                    >
                      {isDone && <CheckCircle2 className="size-3" aria-hidden="true" />}
                      {isDone ? "Verified" : "Simulate Sync"}
                    </button>
                    <a
                      href={`https://leetcode.com/problems/${item.slug}/`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-[4px] border border-border px-2.5 py-1 font-mono text-xs text-path-accent hover:border-accent"
                    >
                      LeetCode <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </DemoShell>
  )
}
