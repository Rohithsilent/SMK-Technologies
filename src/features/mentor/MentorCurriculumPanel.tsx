import { useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react"
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage"
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Code2,
  ExternalLink,
  FileText,
  GripVertical,
  Pencil,
  Plus,
  Presentation,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react"
import { InfoTip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { useMentorData } from "@/features/mentor/MentorDataContext"
import { storage } from "@/lib/firebase"
import {
  detectDocumentKind,
  extractLeetCodeSlug,
  getDocumentEmbedInfo,
  getLessonCohortId,
  getRoadmapStageLabel,
  getRoadmapStages,
  getVideoEmbedInfo,
  sanitizeResourceUrl,
  type LessonDocumentKind,
  type LessonRecord,
  type ProgramSlug,
} from "@/lib/lmsContent"

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024
const ACCEPTED_DOC_TYPES =
  ".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"

const DOC_KIND_OPTIONS: { id: LessonDocumentKind; label: string }[] = [
  { id: "pdf", label: "PDF" },
  { id: "ppt", label: "PPT" },
  { id: "slides", label: "Slides" },
]

const TRACK_OPTIONS: { value: ProgramSlug; label: string }[] = [
  { value: "python", label: "Python" },
  { value: "dsa", label: "DSA" },
  { value: "web-development", label: "Full-Stack Web" },
  { value: "machine-learning", label: "AI / ML" },
]

export function MentorCurriculumPanel({ onNotice }: { onNotice: (msg: string) => void }) {
  const { user } = useAuth()
  const {
    cohorts,
    lessons,
    leetcodeAssignments,
    saveLesson,
    toggleLessonPublished,
    reorderLessons,
    deleteLesson,
    createLeetCodeAssignment,
    updateLeetCodeAssignment,
    deleteLeetCodeAssignment,
  } = useMentorData()

  const [editingLessonId, setEditingLessonId] = useState<string | null>(null)
  const [programSlug, setProgramSlug] = useState<ProgramSlug>("dsa")
  const [lessonCohortId, setLessonCohortId] = useState("all-cohorts")
  const [stageId, setStageId] = useState("dsa-s1")
  const [lessonTitle, setLessonTitle] = useState("")
  const [lessonSummary, setLessonSummary] = useState("")

  const [documentKind, setDocumentKind] = useState<LessonDocumentKind>("pdf")
  const [documentTitle, setDocumentTitle] = useState("")
  const [documentUrl, setDocumentUrl] = useState("")
  const [uploadBusy, setUploadBusy] = useState(false)
  const [uploadError, setUploadError] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [videoTitle, setVideoTitle] = useState("")
  const [videoUrl, setVideoUrl] = useState("")

  const [lessonPublished, setLessonPublished] = useState(true)
  const [lessonBusy, setLessonBusy] = useState(false)

  const [catalogTrackFilter, setCatalogTrackFilter] = useState<"all" | ProgramSlug>("all")
  const [catalogCohortFilter, setCatalogCohortFilter] = useState<string>("all")
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  const [editingLcId, setEditingLcId] = useState<string | null>(null)
  const [confirmDeleteLcId, setConfirmDeleteLcId] = useState<string | null>(null)
  const [lcCohortId, setLcCohortId] = useState(cohorts[0]?.id ?? "all-cohorts")
  const [lcProgramSlug, setLcProgramSlug] = useState<ProgramSlug>("dsa")
  const [lcTitle, setLcTitle] = useState("")
  const [lcSlugOrUrl, setLcSlugOrUrl] = useState("")
  const [lcDifficulty, setLcDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium")
  const [lcDueDate, setLcDueDate] = useState("Week 2")
  const [lcNotes, setLcNotes] = useState("")
  const [lcBusy, setLcBusy] = useState(false)

  const stageOptions = useMemo(() => getRoadmapStages(programSlug), [programSlug])
  const docPreview = getDocumentEmbedInfo(documentUrl, documentKind)
  const videoPreview = getVideoEmbedInfo(videoUrl)

  const cohortNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const c of cohorts) map.set(c.id, `${c.collegeName} — ${c.name}`)
    return map
  }, [cohorts])

  const groupedCatalog = useMemo(() => {
    const filtered = lessons.filter((l) => {
      if (catalogTrackFilter !== "all" && l.programSlug !== catalogTrackFilter) return false
      if (catalogCohortFilter !== "all" && getLessonCohortId(l) !== catalogCohortFilter) {
        return false
      }
      return true
    })

    const groups = new Map<
      string,
      { key: string; programSlug: ProgramSlug; stageId: string; stageLabel: string; items: LessonRecord[] }
    >()

    for (const l of filtered) {
      const key = `${l.programSlug}::${l.stageId}`
      let group = groups.get(key)
      if (!group) {
        group = {
          key,
          programSlug: l.programSlug,
          stageId: l.stageId,
          stageLabel: getRoadmapStageLabel(l.programSlug, l.stageId),
          items: [],
        }
        groups.set(key, group)
      }
      group.items.push(l)
    }

    return Array.from(groups.values())
      .map((g) => ({
        ...g,
        items: [...g.items].sort((a, b) => a.orderIndex - b.orderIndex || a.title.localeCompare(b.title)),
      }))
      .sort((a, b) => {
        if (a.programSlug !== b.programSlug) return a.programSlug.localeCompare(b.programSlug)
        return a.stageId.localeCompare(b.stageId)
      })
  }, [lessons, catalogTrackFilter, catalogCohortFilter])

  function resetLessonForm() {
    setEditingLessonId(null)
    setLessonTitle("")
    setLessonSummary("")
    setDocumentTitle("")
    setDocumentUrl("")
    setVideoTitle("")
    setVideoUrl("")
    setUploadError("")
    setLessonPublished(true)
  }

  function startEditLesson(lesson: LessonRecord) {
    setEditingLessonId(lesson.id)
    setProgramSlug(lesson.programSlug)
    setStageId(lesson.stageId)
    setLessonCohortId(getLessonCohortId(lesson))
    setLessonTitle(lesson.title)
    setLessonSummary(lesson.summary)
    setDocumentUrl(lesson.documentUrl ?? "")
    setDocumentTitle(lesson.documentTitle ?? "")
    setDocumentKind(lesson.documentKind ?? "pdf")
    setVideoUrl(lesson.videoUrl ?? "")
    setVideoTitle(lesson.videoTitle ?? "")
    setLessonPublished(lesson.published)
    setUploadError("")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    setUploadError("")

    const lowerName = file.name.toLowerCase()
    const isPdf = lowerName.endsWith(".pdf") || file.type === "application/pdf"
    const isPpt =
      lowerName.endsWith(".ppt") ||
      lowerName.endsWith(".pptx") ||
      file.type === "application/vnd.ms-powerpoint" ||
      file.type === "application/vnd.openxmlformats-officedocument.presentationml.presentation"

    if (!isPdf && !isPpt) {
      setUploadError("Only .pdf, .ppt, or .pptx files are supported.")
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError("File exceeds 25 MB limit. Host on Google Drive and paste the link.")
      return
    }
    if (!storage || !user) {
      setUploadError("Storage is not configured. Paste a Google Drive / Slides link instead.")
      return
    }

    setUploadBusy(true)
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120)
      const fileRef = storageRef(storage, `lessons/${user.uid}/${Date.now()}-${safeName}`)
      await uploadBytes(fileRef, file, {
        contentType: file.type || (isPdf ? "application/pdf" : "application/vnd.ms-powerpoint"),
      })
      const url = await getDownloadURL(fileRef)
      setDocumentUrl(url)
      setDocumentKind(isPdf ? "pdf" : "ppt")
      if (!documentTitle.trim()) {
        setDocumentTitle(file.name.replace(/\.(pdf|pptx?)$/i, ""))
      }
      onNotice(`Uploaded "${file.name}" and attached to lesson.`)
    } catch (err) {
      setUploadError(
        err instanceof Error && /storage|permission|unauthorized/i.test(err.message)
          ? "Storage upload blocked or not enabled yet. Paste a Google Drive / Slides link instead."
          : "Upload failed. Check connection or paste a Google Drive / Slides link.",
      )
    } finally {
      setUploadBusy(false)
    }
  }

  async function handleSaveLesson(e: FormEvent) {
    e.preventDefault()
    const cleanDoc = documentUrl.trim()
    const cleanVideo = videoUrl.trim()
    const existing = editingLessonId ? lessons.find((l) => l.id === editingLessonId) : undefined

    if (!cleanDoc && !cleanVideo && !existing?.markdownBody) {
      onNotice("Add a PDF/PPT presentation or a video lesson link before saving.")
      return
    }
    if (cleanDoc && !sanitizeResourceUrl(cleanDoc)) {
      onNotice("Enter a valid https:// URL for the PDF / PPT notes.")
      return
    }
    if (cleanVideo && !sanitizeResourceUrl(cleanVideo)) {
      onNotice("Enter a valid https:// URL for the video lesson.")
      return
    }

    const stagePeers = lessons.filter((l) => l.programSlug === programSlug && l.stageId === stageId)
    const nextOrder = existing
      ? existing.orderIndex
      : stagePeers.length > 0
        ? Math.max(...stagePeers.map((l) => l.orderIndex)) + 1
        : 0

    setLessonBusy(true)
    try {
      await saveLesson({
        id: editingLessonId ?? undefined,
        programSlug,
        stageId,
        orderIndex: nextOrder,
        cohortId: lessonCohortId,
        title: lessonTitle,
        summary: lessonSummary,
        documentUrl: cleanDoc || undefined,
        documentTitle: documentTitle.trim() || undefined,
        documentKind: cleanDoc ? detectDocumentKind(cleanDoc, documentKind) : undefined,
        videoUrl: cleanVideo || undefined,
        videoTitle: videoTitle.trim() || undefined,
        markdownBody: existing?.markdownBody,
        starterLanguage: existing?.starterLanguage,
        functionName: existing?.functionName,
        starterCode: existing?.starterCode,
        testCasesJson: existing?.testCasesJson,
        published: lessonPublished,
      })
      const wasEditing = Boolean(editingLessonId)
      resetLessonForm()
      onNotice(
        wasEditing
          ? "Lesson updated."
          : lessonPublished
            ? "Lesson published to Student Portal."
            : "Lesson saved as draft.",
      )
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not save lesson.")
    } finally {
      setLessonBusy(false)
    }
  }

  async function commitGroupOrder(items: LessonRecord[]) {
    const updates = items.map((item, idx) => ({ id: item.id, orderIndex: idx }))
    await reorderLessons(updates)
    onNotice("Lesson order updated.")
  }

  async function moveLesson(items: LessonRecord[], index: number, delta: -1 | 1) {
    const nextIndex = index + delta
    if (nextIndex < 0 || nextIndex >= items.length) return
    const copy = [...items]
    const [moved] = copy.splice(index, 1)
    copy.splice(nextIndex, 0, moved!)
    await commitGroupOrder(copy)
  }

  async function handleDropInGroup(e: DragEvent, items: LessonRecord[], targetId: string) {
    e.preventDefault()
    const sourceId = draggingId
    setDraggingId(null)
    setDragOverId(null)
    if (!sourceId || sourceId === targetId) return
    const fromIdx = items.findIndex((l) => l.id === sourceId)
    const toIdx = items.findIndex((l) => l.id === targetId)
    if (fromIdx === -1 || toIdx === -1) return
    const copy = [...items]
    const [moved] = copy.splice(fromIdx, 1)
    copy.splice(toIdx, 0, moved!)
    await commitGroupOrder(copy)
  }

  function resetLcForm() {
    setEditingLcId(null)
    setLcTitle("")
    setLcSlugOrUrl("")
    setLcNotes("")
    setLcDueDate("Week 2")
    setLcDifficulty("Medium")
  }

  function startEditLc(item: (typeof leetcodeAssignments)[number]) {
    setEditingLcId(item.id)
    setLcCohortId(item.cohortId || "all-cohorts")
    setLcProgramSlug(item.programSlug)
    setLcTitle(item.title)
    setLcSlugOrUrl(item.slug)
    setLcDifficulty(item.difficulty)
    setLcDueDate(item.dueDate)
    setLcNotes(item.notes)
  }

  async function handleAssignLeetCode(e: FormEvent) {
    e.preventDefault()
    const cleanSlug = extractLeetCodeSlug(lcSlugOrUrl)
    if (!cleanSlug) {
      onNotice("Enter a valid LeetCode URL or problem slug (e.g. two-sum).")
      return
    }
    setLcBusy(true)
    try {
      const payload = {
        cohortId: lcCohortId || cohorts[0]?.id || "all-cohorts",
        programSlug: lcProgramSlug,
        title: lcTitle.trim(),
        slug: cleanSlug,
        difficulty: lcDifficulty,
        dueDate: lcDueDate.trim(),
        notes: lcNotes.trim(),
      }
      if (editingLcId) {
        await updateLeetCodeAssignment(editingLcId, payload)
        onNotice(`Updated "${cleanSlug}".`)
      } else {
        await createLeetCodeAssignment(payload)
        onNotice(`Assigned LeetCode "${cleanSlug}" to student tracker.`)
      }
      resetLcForm()
    } finally {
      setLcBusy(false)
    }
  }

  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-2">
      <section className="editorial-panel min-w-0 border p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-2xl text-foreground sm:text-3xl">
            <BookOpen className="size-5 shrink-0 text-path-accent" aria-hidden="true" />
            {editingLessonId ? "Edit Lesson Module" : "Publish Lesson Module"}
          </h2>
          <div className="flex items-center gap-2">
            {editingLessonId && (
              <button
                type="button"
                onClick={resetLessonForm}
                className="font-mono text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
            <InfoTip label="Lesson resource types" align="right">
              <p className="font-semibold text-foreground">Cohort Targeting &amp; Ordering</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted-foreground">
                <li>Target a specific cohort or All Active Cohorts.</li>
                <li>Save as Draft first, then toggle Live when ready.</li>
                <li>Drag handles or ↑/↓ buttons below reorder lessons within a stage.</li>
              </ul>
            </InfoTip>
          </div>
        </div>

        <form onSubmit={(e) => void handleSaveLesson(e)} className="mt-4 grid min-w-0 gap-3.5">
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="font-mono text-[13px] uppercase text-muted-foreground">Cohort</label>
              <select
                value={lessonCohortId}
                onChange={(e) => setLessonCohortId(e.target.value)}
                className="form-control mt-1 py-2 text-sm"
              >
                <option value="all-cohorts">All Active Cohorts</option>
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.collegeName} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label className="font-mono text-[13px] uppercase text-muted-foreground">Track</label>
              <select
                value={programSlug}
                onChange={(e) => {
                  const next = e.target.value as ProgramSlug
                  setProgramSlug(next)
                  const nextStages = getRoadmapStages(next)
                  if (nextStages[0]) setStageId(nextStages[0].id)
                }}
                className="form-control mt-1 py-2 text-sm"
              >
                {TRACK_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="min-w-0">
            <label className="font-mono text-[13px] uppercase text-muted-foreground">Stage</label>
            <select
              value={stageId}
              onChange={(e) => setStageId(e.target.value)}
              className="form-control mt-1 py-2 text-sm"
              required
            >
              {stageOptions.map((st) => (
                <option key={st.id} value={st.id}>
                  Stage {st.order} · {st.title} ({st.id})
                </option>
              ))}
            </select>
          </div>

          <input
            value={lessonTitle}
            onChange={(e) => setLessonTitle(e.target.value)}
            placeholder="Lesson Title (e.g. Variable Sliding Window Patterns)"
            className="form-control py-2 text-sm"
            required
          />
          <input
            value={lessonSummary}
            onChange={(e) => setLessonSummary(e.target.value)}
            placeholder="1-line outcome summary"
            className="form-control py-2 text-sm"
          />

          {/* PDF / PPT / Google Slides */}
          <div className="grid min-w-0 gap-2.5 border border-border/80 bg-secondary/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-foreground">
                {documentKind === "pdf" ? (
                  <FileText className="size-3.5 text-path-accent" aria-hidden="true" />
                ) : (
                  <Presentation className="size-3.5 text-path-accent" aria-hidden="true" />
                )}
                PDF Notes / PPT Deck
                <InfoTip label="Supported document links">
                  <p className="font-semibold text-foreground">Supported Documents</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted-foreground">
                    <li>Upload a local <code className="font-mono">.pdf</code>, <code className="font-mono">.ppt</code>, or <code className="font-mono">.pptx</code> (max 25 MB).</li>
                    <li>Or paste a Google Drive PDF/PPT, Google Slides, or direct HTTPS URL.</li>
                  </ul>
                </InfoTip>
              </div>
              <div className="flex items-center gap-1">
                {DOC_KIND_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDocumentKind(opt.id)}
                    className={`min-h-7 rounded-[3px] border px-2 font-mono text-[11px] font-semibold cursor-pointer transition-colors ${
                      documentKind === opt.id
                        ? "border-accent bg-[var(--coral-bg)] text-foreground"
                        : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="url"
                value={documentUrl}
                onChange={(e) => {
                  const val = e.target.value
                  setDocumentUrl(val)
                  setUploadError("")
                  if (val.trim()) {
                    setDocumentKind((prev) => detectDocumentKind(val, prev))
                  }
                }}
                placeholder="Paste Google Drive / Slides / PDF / PPT URL..."
                className="form-control min-w-0 flex-1 py-2 font-mono text-sm"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_DOC_TYPES}
                onChange={(e) => void handleFileUpload(e)}
                className="hidden"
                aria-label="Upload PDF or PPT file"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadBusy}
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0 cursor-pointer"
              >
                <Upload className="size-3.5" aria-hidden="true" />
                {uploadBusy ? "Uploading..." : "Upload"}
              </Button>
            </div>

            <input
              value={documentTitle}
              onChange={(e) => setDocumentTitle(e.target.value)}
              placeholder="Document label (optional, e.g. Sliding Window Deck)"
              className="form-control py-1.5 text-sm"
            />

            {uploadError && (
              <p className="font-mono text-xs text-path-accent" role="alert">
                {uploadError}
              </p>
            )}

            {docPreview && (
              <div className="flex flex-wrap items-center justify-between gap-2 border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-xs">
                <span className="truncate text-[var(--success-ink)]">
                  {docPreview.label} · {docPreview.renderMode === "iframe" ? "Inline preview" : "External link"}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={docPreview.openUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-foreground hover:underline"
                  >
                    Open <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setDocumentUrl("")
                      setDocumentTitle("")
                    }}
                    aria-label="Remove attached document"
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Recorded / Google Meet Video Lesson */}
          <div className="grid min-w-0 gap-2.5 border border-border/80 bg-secondary/20 p-3.5">
            <div className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-foreground">
              <Video className="size-3.5 text-[var(--svg-blue-ink)]" aria-hidden="true" />
              Video Lesson / Meet Recording
              <InfoTip label="Supported video links">
                <p className="font-semibold text-foreground">Supported Video Sources</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted-foreground">
                  <li>Google Drive / Google Meet recording link (set to &ldquo;Anyone with link&rdquo;).</li>
                  <li>YouTube (public or unlisted), Loom, Vimeo, or direct <code className="font-mono">.mp4</code> URL.</li>
                </ul>
              </InfoTip>
            </div>

            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="Paste Meet recording (Drive), YouTube, Loom, Vimeo, or .mp4 URL..."
              className="form-control py-2 font-mono text-sm"
            />
            <input
              value={videoTitle}
              onChange={(e) => setVideoTitle(e.target.value)}
              placeholder="Video label (optional, e.g. Live Meet Class — 45 min)"
              className="form-control py-1.5 text-sm"
            />

            {videoPreview && (
              <div className="flex flex-wrap items-center justify-between gap-2 border border-border/80 bg-background/60 px-2.5 py-1.5 font-mono text-xs">
                <span className="truncate text-[var(--svg-blue-ink)]">
                  {videoPreview.label} ·{" "}
                  {videoPreview.renderMode === "link" ? "External link" : "Embedded player"}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={videoPreview.openUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-foreground hover:underline"
                  >
                    Open <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setVideoUrl("")
                      setVideoTitle("")
                    }}
                    aria-label="Remove video link"
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex min-h-10 items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                className="size-4 shrink-0"
                checked={lessonPublished}
                onChange={(e) => setLessonPublished(e.target.checked)}
              />
              Publish live to selected cohort
            </label>
            <Button
              type="submit"
              size="sm"
              disabled={lessonBusy || uploadBusy}
              className="w-full cursor-pointer sm:w-auto"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              {lessonBusy ? "Saving..." : editingLessonId ? "Save Changes" : "Save Lesson"}
            </Button>
          </div>
        </form>

        {/* Grouped, Reorderable Active Catalog */}
        <div className="mt-6 border-t border-border/80 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs font-semibold text-foreground">
              Active Catalog ({lessons.length})
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={catalogTrackFilter}
                onChange={(e) => setCatalogTrackFilter(e.target.value as "all" | ProgramSlug)}
                aria-label="Filter catalog by track"
                className="form-control py-1 font-mono text-xs"
              >
                <option value="all">All tracks</option>
                {TRACK_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <select
                value={catalogCohortFilter}
                onChange={(e) => setCatalogCohortFilter(e.target.value)}
                aria-label="Filter catalog by cohort"
                className="form-control py-1 font-mono text-xs"
              >
                <option value="all">All cohorts</option>
                <option value="all-cohorts">Global (All Active)</option>
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {groupedCatalog.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No lessons match this filter.</p>
          ) : (
            <div className="mt-3 grid gap-3">
              {groupedCatalog.map((group) => (
                <div key={group.key} className="border border-border/80 bg-secondary/15">
                  <div className="flex items-center justify-between gap-2 border-b border-border/75 bg-secondary/40 px-3 py-1.5 font-mono text-[11px]">
                    <span className="truncate font-semibold text-foreground">
                      {group.programSlug.toUpperCase()} · {group.stageLabel}
                    </span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {group.items.length}
                    </span>
                  </div>

                  <div className="grid divide-y divide-border/70">
                    {group.items.map((l, idx) => {
                      const hasDoc = Boolean(l.documentUrl)
                      const hasVideo = Boolean(l.videoUrl)
                      const docLabel = (l.documentKind ?? "pdf").toUpperCase()
                      const targetCohort = getLessonCohortId(l)
                      const cohortLabel =
                        targetCohort === "all-cohorts"
                          ? "ALL"
                          : cohortNameById.get(targetCohort) ?? targetCohort
                      const isOver = dragOverId === l.id && draggingId !== l.id

                      return (
                        <div
                          key={l.id}
                          draggable
                          onDragStart={() => setDraggingId(l.id)}
                          onDragOver={(e) => {
                            e.preventDefault()
                            setDragOverId(l.id)
                          }}
                          onDragLeave={() => setDragOverId(null)}
                          onDrop={(e) => void handleDropInGroup(e, group.items, l.id)}
                          onDragEnd={() => {
                            setDraggingId(null)
                            setDragOverId(null)
                          }}
                          className={`flex flex-wrap items-center justify-between gap-2 bg-background/55 px-2.5 py-2 text-sm transition-colors ${
                            isOver ? "ring-2 ring-inset ring-accent" : ""
                          } ${editingLessonId === l.id ? "bg-[var(--coral-bg)]" : ""}`}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <GripVertical
                              className="size-4 shrink-0 text-muted-foreground/70 cursor-grab active:cursor-grabbing"
                              aria-hidden="true"
                            />
                            <span className="w-4 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-foreground">{l.title}</p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1 font-mono text-[11px] text-muted-foreground">
                                <span className="rounded-[2px] border border-border bg-secondary/40 px-1 py-0.5">
                                  {cohortLabel}
                                </span>
                                {hasDoc && (
                                  <span className="rounded-[2px] border border-accent/40 bg-[var(--coral-bg)] px-1 py-0.5 text-path-accent">
                                    {docLabel}
                                  </span>
                                )}
                                {hasVideo && (
                                  <span className="rounded-[2px] border border-blue-500/40 bg-blue-500/10 px-1 py-0.5 text-[var(--svg-blue-ink)]">
                                    VIDEO
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => void moveLesson(group.items, idx, -1)}
                              aria-label={`Move ${l.title} up`}
                              className="inline-flex size-7 items-center justify-center rounded-[3px] border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowUp className="size-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === group.items.length - 1}
                              onClick={() => void moveLesson(group.items, idx, 1)}
                              aria-label={`Move ${l.title} down`}
                              className="inline-flex size-7 items-center justify-center rounded-[3px] border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowDown className="size-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void toggleLessonPublished(l.id, !l.published).then(() =>
                                  onNotice(
                                    !l.published ? `"${l.title}" is now LIVE.` : `"${l.title}" moved to DRAFT.`,
                                  ),
                                )
                              }}
                              className={`min-h-7 rounded-[3px] border px-2 font-mono text-[11px] font-semibold cursor-pointer ${
                                l.published
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                                  : "border-border text-muted-foreground"
                              }`}
                            >
                              {l.published ? "LIVE" : "DRAFT"}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditLesson(l)}
                              aria-label={`Edit ${l.title}`}
                              className="inline-flex size-7 items-center justify-center rounded-[3px] border border-border text-muted-foreground hover:border-accent hover:text-foreground cursor-pointer"
                            >
                              <Pencil className="size-3.5" aria-hidden="true" />
                            </button>
                            {confirmDeleteId === l.id ? (
                              <button
                                type="button"
                                onClick={() => {
                                  void deleteLesson(l.id).then(() => {
                                    setConfirmDeleteId(null)
                                    if (editingLessonId === l.id) resetLessonForm()
                                    onNotice(`Deleted "${l.title}".`)
                                  })
                                }}
                                className="min-h-7 rounded-[3px] bg-[var(--coral-fill)] px-2 font-mono text-[11px] font-semibold text-white cursor-pointer"
                              >
                                Delete?
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(l.id)}
                                aria-label={`Delete ${l.title}`}
                                className="inline-flex size-7 items-center justify-center rounded-[3px] border border-border text-muted-foreground hover:border-accent hover:text-path-accent cursor-pointer"
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="editorial-panel min-w-0 border p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-2xl text-foreground sm:text-3xl">
            <Code2 className="size-5 shrink-0 text-path-accent" aria-hidden="true" />
            {editingLcId ? "Edit LeetCode Problem" : "Assign LeetCode Problem"}
          </h2>
          {editingLcId && (
            <button
              type="button"
              onClick={resetLcForm}
              className="font-mono text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={(e) => void handleAssignLeetCode(e)} className="mt-4 grid min-w-0 gap-3">
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="font-mono text-[13px] uppercase text-muted-foreground">Cohort</label>
              <select
                value={lcCohortId}
                onChange={(e) => setLcCohortId(e.target.value)}
                className="form-control mt-1 py-2 text-sm"
              >
                <option value="all-cohorts">All Active Cohorts</option>
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.inviteCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-mono text-[13px] uppercase text-muted-foreground">Track</label>
              <select
                value={lcProgramSlug}
                onChange={(e) => setLcProgramSlug(e.target.value as ProgramSlug)}
                className="form-control mt-1 py-2 text-sm"
              >
                <option value="dsa">dsa</option>
                <option value="python">python</option>
                <option value="web-development">web-development</option>
                <option value="machine-learning">machine-learning</option>
              </select>
            </div>
          </div>

          <input
            value={lcTitle}
            onChange={(e) => setLcTitle(e.target.value)}
            placeholder="Problem Title (e.g. Longest Substring Without Repeating Characters)"
            className="form-control py-2 text-sm"
            required
          />
          <input
            value={lcSlugOrUrl}
            onChange={(e) => setLcSlugOrUrl(e.target.value)}
            placeholder="LeetCode URL or slug (e.g. https://leetcode.com/problems/two-sum/)"
            className="form-control py-2 font-mono text-sm"
            required
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={lcDifficulty}
              onChange={(e) => setLcDifficulty(e.target.value as "Easy" | "Medium" | "Hard")}
              className="form-control py-2 text-sm"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <input
              value={lcDueDate}
              onChange={(e) => setLcDueDate(e.target.value)}
              placeholder="Due (e.g. Week 2 / Friday)"
              className="form-control py-2 text-sm"
            />
          </div>

          <textarea
            rows={2}
            value={lcNotes}
            onChange={(e) => setLcNotes(e.target.value)}
            placeholder="Mentor hint / target complexity (e.g. Solve in O(N) sliding window)"
            className="form-control min-h-[3.5rem] py-2 text-sm"
          />

          <Button type="submit" size="sm" disabled={lcBusy} className="cursor-pointer justify-self-start">
            <Plus className="size-3.5" aria-hidden="true" />
            {lcBusy
              ? "Saving..."
              : editingLcId
                ? "Save Changes"
                : "Assign LeetCode Problem"}
          </Button>
        </form>

        <div className="mt-5 border-t border-border/80 pt-4">
          <p className="font-mono text-xs text-muted-foreground">
            Assigned Sheet ({leetcodeAssignments.length})
          </p>
          {leetcodeAssignments.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No LeetCode assignments created yet.</p>
          ) : (
            <div className="mt-2 grid max-h-72 gap-2 overflow-y-auto">
              {leetcodeAssignments.map((a) => {
                const cohortBadge =
                  !a.cohortId || a.cohortId === "all-cohorts"
                    ? "ALL"
                    : cohortNameById.get(a.cohortId) ?? a.cohortId
                const diffClass =
                  a.difficulty === "Easy"
                    ? "text-[var(--success-ink)]"
                    : a.difficulty === "Hard"
                      ? "text-path-accent"
                      : "text-amber-500"
                return (
                  <div
                    key={a.id}
                    className={`flex flex-wrap items-center justify-between gap-2 border px-3 py-2.5 text-sm ${
                      editingLcId === a.id
                        ? "border-accent bg-[var(--coral-bg)]"
                        : "border-border/75 bg-background/50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{a.title}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                        <span className="rounded-[2px] border border-border bg-secondary/40 px-1 py-0.5 text-[11px]">
                          {cohortBadge}
                        </span>
                        <span className={diffClass}>{a.difficulty}</span>
                        <span>· {a.dueDate}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <a
                        href={`https://leetcode.com/problems/${a.slug}/`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${a.title} on LeetCode`}
                        className="inline-flex size-7 items-center justify-center rounded-[3px] border border-border text-path-accent hover:border-accent"
                      >
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => startEditLc(a)}
                        aria-label={`Edit ${a.title}`}
                        className="inline-flex size-7 items-center justify-center rounded-[3px] border border-border text-muted-foreground hover:border-accent hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </button>
                      {confirmDeleteLcId === a.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            void deleteLeetCodeAssignment(a.id).then(() => {
                              setConfirmDeleteLcId(null)
                              if (editingLcId === a.id) resetLcForm()
                              onNotice(`Deleted "${a.title}".`)
                            })
                          }}
                          className="min-h-7 rounded-[3px] bg-[var(--coral-fill)] px-2 font-mono text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Delete?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteLcId(a.id)}
                          aria-label={`Delete ${a.title}`}
                          className="inline-flex size-7 items-center justify-center rounded-[3px] border border-border text-muted-foreground hover:border-accent hover:text-path-accent cursor-pointer"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
