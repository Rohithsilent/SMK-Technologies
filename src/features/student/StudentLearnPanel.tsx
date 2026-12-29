import { useEffect, useMemo, useState, type FormEvent } from "react"
import {
  CheckCircle2,
  Code2,
  GraduationCap,
  MessageSquare,
  Play,
  RotateCcw,
} from "lucide-react"
import { MarkdownRenderer } from "@/components/MarkdownRenderer"
import { EmptyState } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useStudentData } from "@/features/student/StudentDataContext"
import { runSandboxedCode, type CodeRunResult } from "@/lib/codeRunner"
import { lessonTestCases, type LessonRecord, type ProgramSlug } from "@/lib/lmsContent"

const TRACK_FILTERS: { id: "all" | ProgramSlug; label: string }[] = [
  { id: "all", label: "All Tracks" },
  { id: "python", label: "Python" },
  { id: "dsa", label: "DSA" },
  { id: "web-development", label: "Full-Stack" },
  { id: "machine-learning", label: "AI / ML" },
]

export function StudentLearnPanel() {
  const { lessons, completedLessonIds, topicDoubts, markLessonCompleted, askTopicDoubt } =
    useStudentData()

  const [trackFilter, setTrackFilter] = useState<"all" | ProgramSlug>("all")
  const filteredLessons = useMemo(() => {
    if (trackFilter === "all") return lessons
    return lessons.filter((l) => l.programSlug === trackFilter)
  }, [lessons, trackFilter])

  const [selectedId, setSelectedId] = useState<string>(lessons[0]?.id ?? "")
  const activeLesson: LessonRecord | undefined = useMemo(
    () =>
      filteredLessons.find((l) => l.id === selectedId) ??
      filteredLessons[0] ??
      lessons[0],
    [filteredLessons, selectedId, lessons],
  )

  const [code, setCode] = useState(activeLesson?.starterCode ?? "")
  const [running, setRunning] = useState(false)
  const [runResult, setRunResult] = useState<CodeRunResult | null>(null)
  const [doubtText, setDoubtText] = useState("")
  const [doubtBusy, setDoubtBusy] = useState(false)
  const [doubtStatus, setDoubtStatus] = useState("")

  useEffect(() => {
    if (!activeLesson) return
    setCode(activeLesson.starterCode)
    setRunResult(null)
  }, [activeLesson?.id, activeLesson?.starterCode])

  const lessonDoubts = useMemo(
    () =>
      activeLesson
        ? topicDoubts.filter((d) => d.contextId === activeLesson.id)
        : [],
    [topicDoubts, activeLesson],
  )

  async function handleRunDrill() {
    if (!activeLesson) return
    const tests = lessonTestCases(activeLesson)
    setRunning(true)
    const res = await runSandboxedCode({
      language: activeLesson.starterLanguage,
      code,
      functionName: activeLesson.functionName || "solve",
      testCases: tests,
    })
    setRunResult(res)
    setRunning(false)
    if (res.allPassed) {
      await markLessonCompleted(activeLesson.id, activeLesson.programSlug)
    }
  }

  async function handleAskDoubt(e: FormEvent) {
    e.preventDefault()
    if (!activeLesson || doubtText.trim().length < 5) return
    setDoubtBusy(true)
    setDoubtStatus("")
    try {
      await askTopicDoubt({
        programSlug: activeLesson.programSlug,
        contextId: activeLesson.id,
        contextLabel: activeLesson.title,
        question: doubtText.trim(),
      })
      setDoubtText("")
      setDoubtStatus("Question posted to mentor queue.")
    } finally {
      setDoubtBusy(false)
    }
  }

  if (!activeLesson) {
    return (
      <EmptyState
        icon={GraduationCap}
        title="No lessons published yet"
        help="Check back soon or practice in the Roadmap and Coding Tests."
      />
    )
  }

  const testCases = lessonTestCases(activeLesson)
  const isCompleted = completedLessonIds.has(activeLesson.id)

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-border/80 bg-secondary/35 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {TRACK_FILTERS.map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setTrackFilter(tf.id)}
              className={`rounded-[3px] border px-2.5 py-1 font-mono text-[13px] font-medium transition-colors cursor-pointer ${
                trackFilter === tf.id
                  ? "border-accent bg-[var(--coral-bg)] text-foreground"
                  : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[13px] text-muted-foreground tabular-nums">
          {completedLessonIds.size}/{lessons.length} lessons completed
        </span>
      </div>

      <div className="grid gap-4 xl:grid-cols-[240px_minmax(0,1fr)_minmax(0,1fr)]">
        <aside className="flex flex-col gap-2">
          <p className="font-mono text-xs font-semibold text-muted-foreground">
            Interactive Text Modules ({filteredLessons.length})
          </p>
          {filteredLessons.map((lesson) => {
            const active = lesson.id === activeLesson.id
            const done = completedLessonIds.has(lesson.id)
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setSelectedId(lesson.id)}
                className={`editorial-panel border p-3.5 text-left transition-colors cursor-pointer ${
                  active ? "border-accent bg-[var(--coral-bg)]" : "hover:border-foreground/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-path-accent">{lesson.programSlug}</span>
                  {done && (
                    <span className="inline-flex items-center gap-1 text-[var(--success-ink)]">
                      <CheckCircle2 className="size-3" aria-hidden="true" /> Done
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-semibold leading-snug text-foreground">
                  {lesson.title}
                </p>
                <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">
                  {lesson.summary}
                </p>
              </button>
            )
          })}
        </aside>

        <div className="flex flex-col gap-4">
          <section className="editorial-panel border p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
              <div>
                <p className="font-mono text-xs font-semibold text-path-accent">
                  {activeLesson.programSlug} · Stage {activeLesson.stageId}
                </p>
                <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">
                  {activeLesson.title}
                </h2>
              </div>
              {isCompleted && (
                <span className="inline-flex items-center gap-1 rounded-[3px] border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-semibold uppercase text-[var(--success-ink)]">
                  <CheckCircle2 className="size-3" aria-hidden="true" /> Completed
                </span>
              )}
            </div>
            <div className="mt-4">
              <MarkdownRenderer content={activeLesson.markdownBody} />
            </div>

            {testCases.length === 0 && !isCompleted && (
              <div className="mt-5 border-t border-border/80 pt-4">
                <Button
                  type="button"
                  size="sm"
                  className="cursor-pointer"
                  onClick={() => void markLessonCompleted(activeLesson.id, activeLesson.programSlug)}
                >
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  Mark Concept Reading Complete
                </Button>
              </div>
            )}
          </section>

          <section className="editorial-panel border p-5">
            <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
              <MessageSquare className="size-3.5" aria-hidden="true" />
              Lesson Doubts &amp; Mentor Replies ({lessonDoubts.length})
            </div>

            <form onSubmit={(e) => void handleAskDoubt(e)} className="mt-3 flex flex-col gap-2">
              <textarea
                rows={2}
                value={doubtText}
                onChange={(e) => setDoubtText(e.target.value)}
                placeholder="Stuck on a dry-run step or complexity bound? Ask your batch mentor..."
                className="form-control min-h-[3.5rem] py-2 text-sm"
                required
              />
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[13px] text-[var(--success-ink)]">{doubtStatus}</span>
                <Button type="submit" size="sm" disabled={doubtBusy} className="cursor-pointer">
                  {doubtBusy ? "Posting..." : "Ask Mentor"}
                </Button>
              </div>
            </form>

            {lessonDoubts.length > 0 && (
              <div className="mt-4 grid gap-2.5 border-t border-border/70 pt-3">
                {lessonDoubts.map((d) => (
                  <div key={d.id} className="border border-border/70 bg-background/45 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs">
                      <span className="font-semibold text-foreground">{d.studentName}</span>
                      <span className={d.status === "answered" ? "text-[var(--success-ink)]" : "text-path-accent"}>
                        {d.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="mt-1 text-foreground/95">{d.question}</p>
                    {d.mentorReply && (
                      <div className="mt-2 border border-emerald-500/40 bg-emerald-500/10 px-3 py-2">
                        <p className="font-mono text-xs font-semibold text-[var(--success-ink)]">
                          {d.repliedBy || "SMK Mentor"}
                        </p>
                        <p className="mt-0.5 text-foreground/90">{d.mentorReply}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="editorial-panel flex flex-col justify-between border">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 px-4 py-3">
              <div className="flex items-center gap-2 font-mono text-sm font-semibold text-foreground">
                <Code2 className="size-4 text-path-accent" aria-hidden="true" />
                <span>Hands-On Drill · {activeLesson.starterLanguage}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCode(activeLesson.starterCode)
                    setRunResult(null)
                  }}
                  className="inline-flex items-center gap-1 rounded-[3px] border border-border px-2.5 py-1 font-mono text-[13px] text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <RotateCcw className="size-3" aria-hidden="true" /> Reset
                </button>
                <Button
                  type="button"
                  size="sm"
                  disabled={running || testCases.length === 0}
                  onClick={() => void handleRunDrill()}
                  className="cursor-pointer"
                >
                  <Play className="size-3" aria-hidden="true" />
                  {running ? "Running..." : "Run Code Lab"}
                </Button>
              </div>
            </div>

            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              aria-label="Lesson interactive code editor"
              className="h-80 w-full resize-y border-b border-border/80 bg-[var(--terminal-surface)] p-4 font-mono text-sm leading-6 text-[var(--terminal-ink)] outline-none"
            />
          </div>

          <div className="p-4" aria-live="polite">
            <div className="flex items-center justify-between font-mono text-[13px] text-muted-foreground">
              <span>Test Verdicts ({testCases.length} cases)</span>
              {runResult && !runResult.compileError && (
                <span className={runResult.allPassed ? "text-[var(--success-ink)] font-semibold" : "text-path-accent"}>
                  {runResult.passedCount}/{runResult.totalCount} Passed
                </span>
              )}
            </div>

            {runResult?.compileError && (
              <pre className="mt-2 overflow-x-auto border border-accent/40 bg-[var(--coral-bg)] p-3 font-mono text-[13px] text-foreground">
                {runResult.compileError}
              </pre>
            )}

            <div className="mt-2.5 grid gap-2">
              {testCases.map((tc, idx) => {
                const outcome = runResult?.outcomes[idx]
                return (
                  <div
                    key={tc.id}
                    className="flex items-center justify-between gap-2 border border-border/75 bg-background/50 px-3 py-2 font-mono text-[13px]"
                  >
                    <span className="truncate text-foreground">{tc.label}</span>
                    {!outcome ? (
                      <span className="text-muted-foreground">READY</span>
                    ) : outcome.passed ? (
                      <span className="text-[var(--success-ink)] font-semibold">PASS</span>
                    ) : (
                      <span className="text-path-accent">
                        FAIL {outcome.error ? `(${outcome.error})` : `got ${outcome.actualDisplay}`}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
