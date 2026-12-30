import { useEffect, useMemo, useState, type FormEvent } from "react"
import { useSearchParams } from "react-router-dom"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  MessageSquare,
  Play,
  Presentation,
  RotateCcw,
  Search,
  Video,
} from "lucide-react"
import { MarkdownRenderer } from "@/components/MarkdownRenderer"
import { EmptyState } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useStudentData } from "@/features/student/StudentDataContext"
import { runSandboxedCode, type CodeRunResult } from "@/lib/codeRunner"
import {
  getDocumentEmbedInfo,
  getRoadmapStageLabel,
  getVideoEmbedInfo,
  lessonTestCases,
  type LessonRecord,
  type ProgramSlug,
} from "@/lib/lmsContent"

const TRACK_FILTERS: { id: "all" | ProgramSlug; label: string }[] = [
  { id: "all", label: "All Tracks" },
  { id: "python", label: "Python" },
  { id: "dsa", label: "DSA" },
  { id: "web-development", label: "Full-Stack" },
  { id: "machine-learning", label: "AI / ML" },
]

type StatusFilter = "all" | "todo" | "done"

export function StudentLearnPanel() {
  const { lessons, completedLessonIds, topicDoubts, markLessonCompleted, askTopicDoubt } =
    useStudentData()
  const [searchParams, setSearchParams] = useSearchParams()

  const [trackFilter, setTrackFilter] = useState<"all" | ProgramSlug>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [collapsedStages, setCollapsedStages] = useState<Set<string>>(() => new Set())

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return lessons.filter((l) => {
      if (trackFilter !== "all" && l.programSlug !== trackFilter) return false
      const done = completedLessonIds.has(l.id)
      if (statusFilter === "todo" && done) return false
      if (statusFilter === "done" && !done) return false
      if (q) {
        const hay = `${l.title} ${l.summary} ${l.stageId} ${l.programSlug}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [lessons, trackFilter, statusFilter, searchQuery, completedLessonIds])

  const groupedStages = useMemo(() => {
    const map = new Map<
      string,
      { key: string; programSlug: ProgramSlug; stageId: string; label: string; items: LessonRecord[] }
    >()
    for (const lesson of filteredLessons) {
      const key = `${lesson.programSlug}::${lesson.stageId}`
      let group = map.get(key)
      if (!group) {
        group = {
          key,
          programSlug: lesson.programSlug,
          stageId: lesson.stageId,
          label: getRoadmapStageLabel(lesson.programSlug, lesson.stageId),
          items: [],
        }
        map.set(key, group)
      }
      group.items.push(lesson)
    }
    return Array.from(map.values())
      .map((g) => ({
        ...g,
        items: [...g.items].sort((a, b) => a.orderIndex - b.orderIndex || a.title.localeCompare(b.title)),
      }))
      .sort((a, b) => {
        if (a.programSlug !== b.programSlug) return a.programSlug.localeCompare(b.programSlug)
        return a.stageId.localeCompare(b.stageId)
      })
  }, [filteredLessons])

  // Linear ordered lesson list matching the accordion sequence (for Prev / Next navigation).
  const orderedLessons = useMemo(
    () => groupedStages.flatMap((g) => g.items),
    [groupedStages],
  )

  const urlLessonId = searchParams.get("lesson") || ""
  const defaultLesson = useMemo(
    () =>
      orderedLessons.find((l) => !completedLessonIds.has(l.id)) ??
      orderedLessons[0] ??
      lessons.find((l) => !completedLessonIds.has(l.id)) ??
      lessons[0],
    [orderedLessons, lessons, completedLessonIds],
  )

  const activeLesson: LessonRecord | undefined = useMemo(
    () =>
      (urlLessonId ? lessons.find((l) => l.id === urlLessonId) : undefined) ?? defaultLesson,
    [urlLessonId, lessons, defaultLesson],
  )

  function selectLesson(lessonId: string) {
    const next = new URLSearchParams(searchParams)
    next.set("lesson", lessonId)
    setSearchParams(next, { replace: true })
  }

  // Auto-expand the active lesson's stage group when activeLesson changes.
  useEffect(() => {
    if (!activeLesson) return
    const key = `${activeLesson.programSlug}::${activeLesson.stageId}`
    setCollapsedStages((prev) => {
      if (!prev.has(key)) return prev
      const next = new Set(prev)
      next.delete(key)
      return next
    })
  }, [activeLesson?.id, activeLesson?.programSlug, activeLesson?.stageId])

  const [code, setCode] = useState(activeLesson?.starterCode ?? "")
  const [running, setRunning] = useState(false)
  const [runResult, setRunResult] = useState<CodeRunResult | null>(null)
  const [doubtText, setDoubtText] = useState("")
  const [doubtBusy, setDoubtBusy] = useState(false)
  const [doubtStatus, setDoubtStatus] = useState("")

  useEffect(() => {
    if (!activeLesson) return
    setCode(activeLesson.starterCode ?? "")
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
      language: activeLesson.starterLanguage ?? "python",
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

  if (lessons.length === 0) {
    return (
      <EmptyState
        icon={GraduationCap}
        title="No lessons published yet"
        help="Check back soon or practice in the Roadmap and Coding Tests."
      />
    )
  }

  const testCases = activeLesson ? lessonTestCases(activeLesson) : []
  const hasCodeLab = testCases.length > 0
  const videoInfo = getVideoEmbedInfo(activeLesson?.videoUrl)
  const docInfo = getDocumentEmbedInfo(activeLesson?.documentUrl, activeLesson?.documentKind)
  const isCompleted = activeLesson ? completedLessonIds.has(activeLesson.id) : false

  const activeIdx = activeLesson
    ? orderedLessons.findIndex((l) => l.id === activeLesson.id)
    : -1
  const prevLesson = activeIdx > 0 ? orderedLessons[activeIdx - 1] : undefined
  const nextLesson =
    activeIdx >= 0 && activeIdx < orderedLessons.length - 1
      ? orderedLessons[activeIdx + 1]
      : undefined

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex flex-col gap-2.5 border border-border/80 bg-secondary/35 px-3 py-2.5 sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {TRACK_FILTERS.map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTrackFilter(tf.id)}
                className={`min-h-9 rounded-[3px] border px-2.5 py-1 font-mono text-xs font-medium transition-colors cursor-pointer sm:min-h-8 ${
                  trackFilter === tf.id
                    ? "border-accent bg-[var(--coral-bg)] text-foreground"
                    : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {completedLessonIds.size}/{lessons.length} completed
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lessons..."
              aria-label="Search lessons"
              className="form-control min-h-9 py-1 pl-8 pr-2.5 text-sm"
            />
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Filter by completion">
            {(
              [
                ["all", "All"],
                ["todo", "To do"],
                ["done", "Done"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setStatusFilter(id)}
                className={`min-h-9 rounded-[3px] border px-2.5 font-mono text-xs cursor-pointer sm:min-h-8 ${
                  statusFilter === id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className={`grid min-w-0 gap-4 ${
          hasCodeLab
            ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] 2xl:grid-cols-[290px_minmax(0,1fr)_minmax(0,1fr)]"
            : "xl:grid-cols-[300px_minmax(0,1fr)]"
        }`}
      >
        {/* Collapsible Stage Accordions */}
        <aside className={`flex min-w-0 flex-col gap-2 ${hasCodeLab ? "xl:col-span-2 2xl:col-span-1" : ""}`}>
          <details className={`group ${hasCodeLab ? "2xl:open" : "xl:open"}`} open>
            <summary
              className={`flex min-h-10 cursor-pointer list-none items-center justify-between border border-border/80 bg-secondary/40 px-3 py-2 font-mono text-xs font-semibold text-foreground ${
                hasCodeLab ? "2xl:hidden" : "xl:hidden"
              }`}
            >
              <span className="truncate">
                Syllabus ({filteredLessons.length}) · {activeLesson?.title ?? "Pick a lesson"}
              </span>
              <span className="shrink-0 text-path-accent transition-transform group-open:rotate-180">▾</span>
            </summary>

            {groupedStages.length === 0 ? (
              <p className="mt-2 border border-border/75 bg-background/40 p-3 text-xs text-muted-foreground">
                No lessons match your search or filter.
              </p>
            ) : (
              <div className="mt-2 grid gap-2 xl:mt-0 xl:max-h-[calc(100vh-14rem)] xl:overflow-y-auto xl:pr-0.5">
                {groupedStages.map((stage) => {
                  const stageDone = stage.items.filter((i) => completedLessonIds.has(i.id)).length
                  const isCollapsed = collapsedStages.has(stage.key)
                  return (
                    <div key={stage.key} className="border border-border/80 bg-background/40">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedStages((prev) => {
                            const next = new Set(prev)
                            if (next.has(stage.key)) next.delete(stage.key)
                            else next.add(stage.key)
                            return next
                          })
                        }
                        aria-expanded={!isCollapsed}
                        className="flex w-full items-center justify-between gap-2 bg-secondary/45 px-3 py-2 text-left font-mono text-xs cursor-pointer hover:bg-secondary/70"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {stage.programSlug.toUpperCase()} · {stage.label}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                          <span>
                            {stageDone}/{stage.items.length}
                          </span>
                          {isCollapsed ? (
                            <ChevronDown className="size-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronUp className="size-3.5" aria-hidden="true" />
                          )}
                        </div>
                      </button>

                      {!isCollapsed && (
                        <div className="grid divide-y divide-border/70">
                          {stage.items.map((lesson, idx) => {
                            const active = activeLesson?.id === lesson.id
                            const done = completedLessonIds.has(lesson.id)
                            return (
                              <button
                                key={lesson.id}
                                type="button"
                                onClick={() => selectLesson(lesson.id)}
                                className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                                  active
                                    ? "bg-[var(--coral-bg)] border-l-2 border-l-accent"
                                    : "hover:bg-secondary/25"
                                }`}
                              >
                                <span
                                  className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-[2px] font-mono text-[10px] font-semibold tabular-nums ${
                                    done
                                      ? "bg-[var(--success-fill)] text-white"
                                      : active
                                        ? "bg-[var(--coral-fill)] text-white"
                                        : "border border-border bg-background text-muted-foreground"
                                  }`}
                                >
                                  {done ? <CheckCircle2 className="size-3" aria-hidden="true" /> : idx + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold leading-snug text-foreground">
                                    {lesson.title}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-1 font-mono text-[10px] text-muted-foreground">
                                    {lesson.documentUrl && (
                                      <span className="rounded-[2px] border border-accent/40 bg-[var(--coral-bg)] px-1 py-0.5 text-path-accent">
                                        {(lesson.documentKind ?? "pdf").toUpperCase()}
                                      </span>
                                    )}
                                    {lesson.videoUrl && (
                                      <span className="rounded-[2px] border border-blue-500/40 bg-blue-500/10 px-1 py-0.5 text-[var(--svg-blue-ink)]">
                                        VIDEO
                                      </span>
                                    )}
                                    {lessonTestCases(lesson).length > 0 && (
                                      <span className="rounded-[2px] border border-border px-1 py-0.5">
                                        LAB
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </details>
        </aside>

        {activeLesson ? (
          <div className="flex min-w-0 flex-col gap-4">
            <section className="editorial-panel min-w-0 border p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-path-accent">
                    {activeLesson.programSlug.toUpperCase()} ·{" "}
                    {getRoadmapStageLabel(activeLesson.programSlug, activeLesson.stageId)}
                  </p>
                  <h2 className="mt-1 font-display text-2xl text-foreground sm:text-3xl">
                    {activeLesson.title}
                  </h2>
                  {activeLesson.summary && (
                    <p className="mt-1 text-sm text-muted-foreground">{activeLesson.summary}</p>
                  )}
                </div>
                {isCompleted ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-[3px] border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-semibold uppercase text-[var(--success-ink)]">
                    <CheckCircle2 className="size-3" aria-hidden="true" /> Completed
                  </span>
                ) : (
                  !hasCodeLab && (
                    <Button
                      type="button"
                      size="sm"
                      className="shrink-0 cursor-pointer"
                      onClick={() =>
                        void markLessonCompleted(activeLesson.id, activeLesson.programSlug)
                      }
                    >
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      Mark Complete
                    </Button>
                  )
                )}
              </div>

              {videoInfo && (
                <div className="mt-4 overflow-hidden border border-border/80 bg-background/40">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-secondary/35 px-3.5 py-2 font-mono text-xs">
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-foreground">
                      <Video className="size-3.5 shrink-0 text-[var(--svg-blue-ink)]" aria-hidden="true" />
                      <span className="truncate">
                        {activeLesson.videoTitle || `${videoInfo.label} Lesson`}
                      </span>
                    </span>
                    <a
                      href={videoInfo.openUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-path-accent hover:underline"
                    >
                      Open <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </div>
                  {videoInfo.renderMode === "iframe" && videoInfo.embedUrl ? (
                    <div className="aspect-video w-full bg-black">
                      <iframe
                        src={videoInfo.embedUrl}
                        title={activeLesson.videoTitle || activeLesson.title}
                        className="h-full w-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                        allowFullScreen
                      />
                    </div>
                  ) : videoInfo.renderMode === "video" && videoInfo.embedUrl ? (
                    <video
                      src={videoInfo.embedUrl}
                      controls
                      preload="metadata"
                      className="aspect-video w-full bg-black"
                    />
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <span className="text-sm text-foreground">{videoInfo.label}</span>
                      <a
                        href={videoInfo.openUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--coral-fill)] px-3.5 py-2 text-sm font-medium text-white hover:opacity-95"
                      >
                        Watch Recording <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {docInfo && (
                <div className="mt-4 overflow-hidden border border-border/80 bg-background/40">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-secondary/35 px-3.5 py-2 font-mono text-xs">
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-foreground">
                      {activeLesson.documentKind === "pdf" ? (
                        <FileText className="size-3.5 shrink-0 text-path-accent" aria-hidden="true" />
                      ) : (
                        <Presentation className="size-3.5 shrink-0 text-path-accent" aria-hidden="true" />
                      )}
                      <span className="truncate">
                        {activeLesson.documentTitle || docInfo.label}
                      </span>
                    </span>
                    <a
                      href={docInfo.openUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-path-accent hover:underline"
                    >
                      Open / Download <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </div>
                  {docInfo.renderMode === "iframe" && docInfo.embedUrl ? (
                    <iframe
                      src={docInfo.embedUrl}
                      title={activeLesson.documentTitle || activeLesson.title}
                      className="h-[520px] w-full border-0 bg-white"
                      allowFullScreen
                    />
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <span className="text-sm text-foreground">{docInfo.label}</span>
                      <a
                        href={docInfo.openUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-[4px] border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:border-accent"
                      >
                        Open Notes <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {activeLesson.markdownBody && (
                <div className="mt-4 min-w-0 overflow-x-auto">
                  <MarkdownRenderer content={activeLesson.markdownBody} />
                </div>
              )}

              {/* Prev / Next Navigation Footer */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!prevLesson}
                  onClick={() => prevLesson && selectLesson(prevLesson.id)}
                  className="cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  <span className="max-w-[140px] truncate sm:max-w-[200px]">
                    {prevLesson ? prevLesson.title : "Previous"}
                  </span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!nextLesson}
                  onClick={() => nextLesson && selectLesson(nextLesson.id)}
                  className="cursor-pointer disabled:cursor-not-allowed"
                >
                  <span className="max-w-[140px] truncate sm:max-w-[200px]">
                    {nextLesson ? nextLesson.title : "All done"}
                  </span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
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
                  placeholder="Stuck on a slide or timestamp in the recording? Ask your batch mentor..."
                  className="form-control min-h-[3.5rem] py-2 text-sm"
                  required
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 font-mono text-[13px] text-[var(--success-ink)]">
                    {doubtStatus}
                  </span>
                  <Button type="submit" size="sm" disabled={doubtBusy} className="shrink-0 cursor-pointer">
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
                        <span
                          className={
                            d.status === "answered" ? "text-[var(--success-ink)]" : "text-path-accent"
                          }
                        >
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
        ) : (
          <EmptyState icon={GraduationCap} title="Pick a lesson" />
        )}

        {hasCodeLab && activeLesson && (
          <section className="editorial-panel flex min-w-0 flex-col justify-between border">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 px-4 py-3">
                <div className="flex items-center gap-2 font-mono text-sm font-semibold text-foreground">
                  <Code2 className="size-4 text-path-accent" aria-hidden="true" />
                  <span>Hands-On Drill · {activeLesson.starterLanguage ?? "python"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCode(activeLesson.starterCode ?? "")
                      setRunResult(null)
                    }}
                    className="inline-flex min-h-10 items-center gap-1 rounded-[3px] border border-border px-2.5 py-1 font-mono text-[13px] text-muted-foreground hover:text-foreground cursor-pointer sm:min-h-8"
                  >
                    <RotateCcw className="size-3" aria-hidden="true" /> Reset
                  </button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={running}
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
                className="h-72 w-full resize-y overflow-x-auto whitespace-pre border-b border-border/80 bg-[var(--terminal-surface)] p-4 font-mono text-base leading-6 text-[var(--terminal-ink)] outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset sm:h-80 sm:text-sm"
              />
            </div>

            <div className="p-4" aria-live="polite">
              <div className="flex items-center justify-between font-mono text-[13px] text-muted-foreground">
                <span>Test Verdicts ({testCases.length} cases)</span>
                {runResult && !runResult.compileError && (
                  <span
                    className={
                      runResult.allPassed ? "font-semibold text-[var(--success-ink)]" : "text-path-accent"
                    }
                  >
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
                      className="flex flex-wrap items-center justify-between gap-2 border border-border/75 bg-background/50 px-3 py-2 font-mono text-[13px]"
                    >
                      <span className="min-w-0 break-words text-foreground">{tc.label}</span>
                      {!outcome ? (
                        <span className="shrink-0 text-muted-foreground">READY</span>
                      ) : outcome.passed ? (
                        <span className="shrink-0 font-semibold text-[var(--success-ink)]">PASS</span>
                      ) : (
                        <span className="min-w-0 break-words text-path-accent">
                          FAIL {outcome.error ? `(${outcome.error})` : `got ${outcome.actualDisplay}`}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
