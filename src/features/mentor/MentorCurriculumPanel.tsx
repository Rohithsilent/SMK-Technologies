import { useState, type FormEvent } from "react"
import { BookOpen, Code2, ExternalLink, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useMentorData } from "@/features/mentor/MentorDataContext"
import type { SupportedLanguage } from "@/lib/codeRunner"
import { extractLeetCodeSlug, type ProgramSlug } from "@/lib/lmsContent"

const DEFAULT_LESSON_TESTS = JSON.stringify(
  [
    { id: "tc-1", label: "Sample 1", args: [[2, 7, 11, 15], 9], expected: [0, 1] },
    { id: "tc-2", label: "Hidden 1", args: [[3, 3], 6], expected: [0, 1], hidden: true },
  ],
  null,
  2,
)

export function MentorCurriculumPanel({ onNotice }: { onNotice: (msg: string) => void }) {
  const { cohorts, lessons, leetcodeAssignments, saveLesson, createLeetCodeAssignment } =
    useMentorData()

  const [programSlug, setProgramSlug] = useState<ProgramSlug>("dsa")
  const [stageId, setStageId] = useState("dsa-s2")
  const [orderIndex, setOrderIndex] = useState(1)
  const [lessonTitle, setLessonTitle] = useState("")
  const [lessonSummary, setLessonSummary] = useState("")
  const [markdownBody, setMarkdownBody] = useState(
    "## Core Mental Model\n\nExplain invariant rules step by step with `O(N)` trace.\n\n- Step 1: Identify window invariant\n- Step 2: Handle empty/negative edges",
  )
  const [starterLanguage, setStarterLanguage] = useState<SupportedLanguage>("python")
  const [functionName, setFunctionName] = useState("solve")
  const [starterCode, setStarterCode] = useState("def solve(nums, target):\n    return []\n")
  const [testCasesJson, setTestCasesJson] = useState(DEFAULT_LESSON_TESTS)
  const [lessonPublished, setLessonPublished] = useState(true)
  const [lessonBusy, setLessonBusy] = useState(false)

  const [lcCohortId, setLcCohortId] = useState(cohorts[0]?.id ?? "all-cohorts")
  const [lcProgramSlug, setLcProgramSlug] = useState<ProgramSlug>("dsa")
  const [lcTitle, setLcTitle] = useState("")
  const [lcSlugOrUrl, setLcSlugOrUrl] = useState("")
  const [lcDifficulty, setLcDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium")
  const [lcDueDate, setLcDueDate] = useState("Week 2")
  const [lcNotes, setLcNotes] = useState("")
  const [lcBusy, setLcBusy] = useState(false)

  async function handleSaveLesson(e: FormEvent) {
    e.preventDefault()
    try {
      JSON.parse(testCasesJson)
    } catch {
      onNotice("Test Cases JSON is invalid. Fix JSON syntax before saving.")
      return
    }
    setLessonBusy(true)
    try {
      await saveLesson({
        programSlug,
        stageId,
        orderIndex,
        title: lessonTitle,
        summary: lessonSummary,
        markdownBody,
        starterLanguage,
        functionName,
        starterCode,
        testCasesJson,
        published: lessonPublished,
      })
      setLessonTitle("")
      setLessonSummary("")
      onNotice("Interactive lesson saved & published to Student Portal.")
    } finally {
      setLessonBusy(false)
    }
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
      await createLeetCodeAssignment({
        cohortId: lcCohortId || cohorts[0]?.id || "all-cohorts",
        programSlug: lcProgramSlug,
        title: lcTitle.trim(),
        slug: cleanSlug,
        difficulty: lcDifficulty,
        dueDate: lcDueDate.trim(),
        notes: lcNotes.trim(),
      })
      setLcTitle("")
      setLcSlugOrUrl("")
      setLcNotes("")
      onNotice(`Assigned LeetCode "${cleanSlug}" to student tracker.`)
    } finally {
      setLcBusy(false)
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="editorial-panel border p-5">
        <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
          <BookOpen className="size-3.5" aria-hidden="true" />
          Interactive Text &amp; Code Lab Authoring
        </div>
        <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">Publish Lesson Module</h2>

        <form onSubmit={(e) => void handleSaveLesson(e)} className="mt-4 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="font-mono text-[13px] uppercase text-muted-foreground">Track</label>
              <select
                value={programSlug}
                onChange={(e) => setProgramSlug(e.target.value as ProgramSlug)}
                className="form-control mt-1 py-2 text-sm"
              >
                <option value="python">python</option>
                <option value="dsa">dsa</option>
                <option value="web-development">web-development</option>
                <option value="machine-learning">machine-learning</option>
              </select>
            </div>
            <div>
              <label className="font-mono text-[13px] uppercase text-muted-foreground">Stage ID</label>
              <input
                value={stageId}
                onChange={(e) => setStageId(e.target.value)}
                placeholder="dsa-s2"
                className="form-control mt-1 py-2 font-mono text-sm"
                required
              />
            </div>
            <div>
              <label className="font-mono text-[13px] uppercase text-muted-foreground">Order</label>
              <input
                type="number"
                min={0}
                max={200}
                value={orderIndex}
                onChange={(e) => setOrderIndex(Number(e.target.value) || 0)}
                className="form-control mt-1 py-2 font-mono text-sm"
              />
            </div>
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

          <div>
            <label className="font-mono text-[13px] uppercase text-muted-foreground">
              Lesson Notes (Markdown)
            </label>
            <textarea
              rows={5}
              value={markdownBody}
              onChange={(e) => setMarkdownBody(e.target.value)}
              className="form-control mt-1 min-h-[7rem] py-2 font-mono text-sm"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-mono text-[13px] uppercase text-muted-foreground">
                Code Lab Language
              </label>
              <select
                value={starterLanguage}
                onChange={(e) => setStarterLanguage(e.target.value as SupportedLanguage)}
                className="form-control mt-1 py-2 text-sm"
              >
                <option value="python">Python 3</option>
                <option value="javascript">JavaScript</option>
                <option value="cpp">C++ 17</option>
                <option value="java">Java 17</option>
              </select>
            </div>
            <div>
              <label className="font-mono text-[13px] uppercase text-muted-foreground">
                Entry Function Name
              </label>
              <input
                value={functionName}
                onChange={(e) => setFunctionName(e.target.value)}
                placeholder="solve"
                className="form-control mt-1 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <label className="font-mono text-[13px] uppercase text-muted-foreground">Starter Code</label>
            <textarea
              rows={3}
              value={starterCode}
              onChange={(e) => setStarterCode(e.target.value)}
              className="form-control mt-1 min-h-[4.5rem] py-2 font-mono text-sm"
            />
          </div>

          <div>
            <label className="font-mono text-[13px] uppercase text-muted-foreground">
              Test Cases JSON (`[]` for reading-only notes)
            </label>
            <textarea
              rows={4}
              value={testCasesJson}
              onChange={(e) => setTestCasesJson(e.target.value)}
              className="form-control mt-1 min-h-[5.5rem] py-2 font-mono text-[13px]"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={lessonPublished}
                onChange={(e) => setLessonPublished(e.target.checked)}
              />
              Publish immediately to students
            </label>
            <Button type="submit" size="sm" disabled={lessonBusy} className="cursor-pointer">
              <Plus className="size-3.5" aria-hidden="true" />
              {lessonBusy ? "Saving..." : "Save Lesson"}
            </Button>
          </div>
        </form>

        <div className="mt-5 border-t border-border/80 pt-4">
          <p className="font-mono text-xs text-muted-foreground">
            Active Catalog ({lessons.length})
          </p>
          {lessons.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No lessons published yet.</p>
          ) : (
            <div className="mt-2 grid max-h-48 gap-2 overflow-y-auto">
              {lessons.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between border border-border/75 bg-background/50 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{l.title}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {l.programSlug} · {l.stageId} · {l.starterLanguage}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[var(--success-ink)]">
                    {l.published ? "LIVE" : "DRAFT"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="editorial-panel border p-5">
        <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
          <Code2 className="size-3.5" aria-hidden="true" />
          LeetCode Homework Queue
        </div>
        <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">Assign LeetCode Problem</h2>

        <form onSubmit={(e) => void handleAssignLeetCode(e)} className="mt-4 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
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
            {lcBusy ? "Assigning..." : "Assign LeetCode Problem"}
          </Button>
        </form>

        <div className="mt-5 border-t border-border/80 pt-4">
          <p className="font-mono text-xs text-muted-foreground">
            Assigned Sheet ({leetcodeAssignments.length})
          </p>
          {leetcodeAssignments.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No LeetCode assignments created yet.</p>
          ) : (
            <div className="mt-2 grid max-h-64 gap-2 overflow-y-auto">
              {leetcodeAssignments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 border border-border/75 bg-background/50 px-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{a.title}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      /{a.slug} · {a.difficulty} · {a.dueDate}
                    </p>
                  </div>
                  <a
                    href={`https://leetcode.com/problems/${a.slug}/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs text-path-accent hover:underline"
                  >
                    Open <ExternalLink className="size-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
