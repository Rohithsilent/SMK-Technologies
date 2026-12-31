import { useState, type FormEvent } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Plus,
  Terminal,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { MentorCurriculumPanel } from "@/features/mentor/MentorCurriculumPanel"
import { useMentorData } from "@/features/mentor/MentorDataContext"
import { MentorOperationsPanel } from "@/features/mentor/MentorOperationsPanel"
import { MentorShell } from "@/features/mentor/MentorShell"
import { safeHttpUrl } from "@/lib/firestoreHelpers"
import type { PersistedProjectSubmission } from "@/types/lms"

export function MentorDashboardPage() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const {
    oaProblems,
    projectsForReview,
    createOaProblem,
    gradeCapstoneProject,
  } = useMentorData()

  const activeSection = pathname.startsWith("/mentor/assessments")
    ? "assessments"
    : pathname.startsWith("/mentor/operations")
      ? "operations"
      : pathname.startsWith("/mentor/capstones")
        ? "capstones"
        : "curriculum"

  const [statusNotice, setStatusNotice] = useState("")

  const [probTier, setProbTier] = useState<"Service / Core IT" | "Product Engineering">(
    "Product Engineering",
  )
  const [probTitle, setProbTitle] = useState("")
  const [probDifficulty, setProbDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium")
  const [probStatement, setProbStatement] = useState("")
  const [probFuncName, setProbFuncName] = useState("solve")
  const [probPyStarter, setProbPyStarter] = useState("def solve(nums, target):\n    return []\n")
  const [probJsStarter, setProbJsStarter] = useState(
    "function solve(nums, target) {\n  return [];\n}\n",
  )
  const [probTestsJson, setProbTestsJson] = useState(
    JSON.stringify(
      [
        { id: "p-1", label: "Visible 1", args: [[2, 7, 11, 15], 9], expected: [0, 1] },
        { id: "p-2", label: "Hidden 1", args: [[3, 3], 6], expected: [0, 1], hidden: true },
      ],
      null,
      2,
    ),
  )

  const [rubricDrafts, setRubricDrafts] = useState<
    Record<string, { arch: number; edge: number; deploy: number; notes: string }>
  >({})

  function flashNotice(msg: string) {
    setStatusNotice(msg)
    window.setTimeout(() => setStatusNotice(""), 3500)
  }

  async function handleCreateProblem(e: FormEvent) {
    e.preventDefault()
    try {
      JSON.parse(probTestsJson)
    } catch {
      flashNotice("Test Cases JSON is invalid. Check syntax.")
      return
    }
    await createOaProblem({
      title: probTitle.trim(),
      tier: probTier,
      difficulty: probDifficulty,
      statement: probStatement.trim(),
      constraints: ["2 <= nums.length <= 10^5", "Target Complexity: O(N)"],
      optimalTime: "O(N)",
      optimalSpace: "O(N)",
      complexityNotes: "Expected linear scan solution.",
      roadmapSlug: "dsa",
      roadmapStageId: "dsa-s2",
      roadmapTopicLabel: "Arrays & Hashing",
      functionNamesJson: JSON.stringify({
        python: probFuncName.trim(),
        javascript: probFuncName.trim(),
        cpp: probFuncName.trim(),
        java: probFuncName.trim(),
      }),
      starterCodeJson: JSON.stringify({
        python: probPyStarter,
        javascript: probJsStarter,
        cpp: `// Implement ${probFuncName.trim()}`,
        java: `// Implement ${probFuncName.trim()}`,
      }),
      testCasesJson: probTestsJson,
      published: true,
    })
    setProbTitle("")
    setProbStatement("")
    flashNotice("Custom OA coding problem published to Problem Bank.")
  }

  async function handleGradeProject(
    proj: PersistedProjectSubmission,
    status: "verified" | "changes_requested",
  ) {
    const draft = rubricDrafts[proj.id] ?? {
      arch: proj.rubricArchitecture || 0,
      edge: proj.rubricEdgeCases || 0,
      deploy: proj.rubricDeployment || 0,
      notes: proj.mentorNotes || "",
    }
    if (status === "changes_requested" && draft.notes.trim().length < 5) {
      flashNotice("Add actionable feedback in Mentor Notes before requesting changes.")
      return
    }
    try {
      await gradeCapstoneProject({
        projectId: proj.id,
        status,
        rubricArchitecture: draft.arch,
        rubricEdgeCases: draft.edge,
        rubricDeployment: draft.deploy,
        mentorNotes: draft.notes,
      })
      flashNotice(`Capstone "${proj.title}" updated to ${status.replace("_", " ")}.`)
    } catch {
      flashNotice("Could not save capstone review. Check connection and try again.")
    }
  }

  const SECTION_TITLES: Record<typeof activeSection, string> = {
    curriculum: "Lessons & LeetCode",
    assessments: "Tests & Question Bank",
    operations: "Attendance & Certs",
    capstones: "Project Reviews",
  }

  return (
    <MentorShell
      activePath={pathname}
      title={SECTION_TITLES[activeSection]}
      onNavigate={(href) => navigate(href)}
    >
      {statusNotice && (
        <div
          className="ws-status-enter mb-4 border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 font-mono text-sm text-[var(--success-ink)]"
          role="status"
        >
          {statusNotice}
        </div>
      )}

      {activeSection === "curriculum" && <MentorCurriculumPanel onNotice={flashNotice} />}

      {activeSection === "assessments" && (
        <div className="grid min-w-0 gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <section className="editorial-panel min-w-0 border p-4 sm:p-5">
            <h2 className="flex items-center gap-2 border-b border-border/80 pb-3 font-display text-[28px] text-foreground sm:text-3xl">
              <Terminal className="size-5 shrink-0 text-path-accent" aria-hidden="true" />
              Author Custom OA Problem
            </h2>

            <form onSubmit={(e) => void handleCreateProblem(e)} className="mt-4 grid gap-3">
              <input
                value={probTitle}
                onChange={(e) => setProbTitle(e.target.value)}
                placeholder="Problem Title"
                className="form-control py-2 text-sm"
                required
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={probTier}
                  onChange={(e) =>
                    setProbTier(e.target.value as "Service / Core IT" | "Product Engineering")
                  }
                  aria-label="Problem tier"
                  className="form-control py-2 text-sm"
                >
                  <option value="Service / Core IT">Service / Core IT</option>
                  <option value="Product Engineering">Product Engineering</option>
                </select>
                <select
                  value={probDifficulty}
                  onChange={(e) =>
                    setProbDifficulty(e.target.value as "Easy" | "Medium" | "Hard")
                  }
                  aria-label="Problem difficulty"
                  className="form-control py-2 text-sm"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={probStatement}
                onChange={(e) => setProbStatement(e.target.value)}
                placeholder="Problem statement & edge-case notes..."
                className="form-control min-h-[4.5rem] py-2 text-sm"
                required
              />
              <input
                value={probFuncName}
                onChange={(e) => setProbFuncName(e.target.value)}
                placeholder="Entry function name (e.g. solve)"
                className="form-control py-2 font-mono text-sm"
                required
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <textarea
                  rows={3}
                  value={probPyStarter}
                  onChange={(e) => setProbPyStarter(e.target.value)}
                  placeholder="Python starter code"
                  className="form-control min-h-[4.5rem] py-2 font-mono text-sm"
                />
                <textarea
                  rows={3}
                  value={probJsStarter}
                  onChange={(e) => setProbJsStarter(e.target.value)}
                  placeholder="JS starter code"
                  className="form-control min-h-[4.5rem] py-2 font-mono text-sm"
                />
              </div>
              <textarea
                rows={4}
                value={probTestsJson}
                onChange={(e) => setProbTestsJson(e.target.value)}
                placeholder="Test cases JSON"
                className="form-control min-h-[5.5rem] py-2 font-mono text-[13px]"
              />
              <Button type="submit" size="sm" className="cursor-pointer justify-self-start">
                <Plus className="size-3.5" aria-hidden="true" /> Save OA Problem
              </Button>
            </form>
          </section>

          <section className="editorial-panel min-w-0 border p-4 sm:p-5">
            <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
              Problem Bank ({oaProblems.length})
            </h2>

            <div className="mt-4 grid max-h-[32rem] gap-2 overflow-y-auto">
              {oaProblems.length === 0 ? (
                <p className="text-sm text-muted-foreground">No custom problems authored yet.</p>
              ) : (
                oaProblems.map((prob) => (
                  <div
                    key={prob.id}
                    className="ws-action-row flex flex-wrap items-center justify-between gap-2 border border-border/75 bg-background/50 px-3 py-2.5 text-sm hover:border-border"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">{prob.title}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {prob.tier} · {prob.difficulty}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-xs ${
                        prob.published ? "text-[var(--success-ink)]" : "text-muted-foreground"
                      }`}
                    >
                      {prob.published ? "LIVE" : "DRAFT"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {activeSection === "operations" && <MentorOperationsPanel onNotice={flashNotice} />}

      {activeSection === "capstones" && (
        <section className="editorial-panel min-w-0 border p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
            <h2 className="flex items-center gap-2 font-display text-3xl text-foreground">
              <FolderGit2 className="size-5 shrink-0 text-path-accent" aria-hidden="true" />
              Student Capstone Submissions
            </h2>
            <span className="border border-border bg-secondary/45 px-2.5 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
              {projectsForReview.length} in queue
            </span>
          </div>

          {projectsForReview.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No student capstone submissions in the review queue yet.
            </p>
          ) : (
            <div className="mt-5 grid gap-4">
              {projectsForReview.map((proj) => {
                const draft = rubricDrafts[proj.id] ?? {
                  arch: proj.rubricArchitecture || 8,
                  edge: proj.rubricEdgeCases || 8,
                  deploy: proj.rubricDeployment || 9,
                  notes: proj.mentorNotes || "",
                }
                return (
                  <div key={proj.id} className="min-w-0 border border-border/80 bg-background/50 p-3.5 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words font-mono text-[13px] text-muted-foreground">
                          {proj.studentName} (@{proj.studentHandle}) ·{" "}
                          {proj.programSlug === "web-development" ? "Full-Stack Web" : "AI & ML"}
                        </p>
                        <h3 className="mt-1 text-lg font-semibold text-foreground">{proj.title}</h3>
                        <div className="mt-1.5 flex flex-wrap gap-4 text-sm text-path-accent">
                          {safeHttpUrl(proj.repoUrl) && (
                            <a
                              href={safeHttpUrl(proj.repoUrl)!}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 hover:underline"
                            >
                              GitHub Repo <ExternalLink className="size-3" />
                            </a>
                          )}
                          {safeHttpUrl(proj.liveUrl) && (
                            <a
                              href={safeHttpUrl(proj.liveUrl)!}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 hover:underline"
                            >
                              Live App <ExternalLink className="size-3" />
                            </a>
                          )}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[13px] font-semibold uppercase ${
                          proj.status === "verified"
                            ? "text-[var(--success-ink)]"
                            : proj.status === "changes_requested"
                              ? "text-path-accent"
                              : "text-[var(--svg-blue-ink)]"
                        }`}
                      >
                        {proj.status.replace("_", " ")}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      {(
                        [
                          ["arch", "Architecture (0-10)"],
                          ["edge", "Edge Cases (0-10)"],
                          ["deploy", "Deployment (0-10)"],
                        ] as const
                      ).map(([field, label]) => (
                        <label key={field} className="grid gap-1 text-sm">
                          <span className="font-mono text-xs uppercase text-muted-foreground">
                            {label}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={draft[field]}
                            onChange={(e) =>
                              setRubricDrafts((prev) => ({
                                ...prev,
                                [proj.id]: {
                                  ...draft,
                                  [field]: Number(e.target.value) || 0,
                                },
                              }))
                            }
                            className="form-control py-1.5 font-mono text-sm"
                          />
                        </label>
                      ))}
                    </div>

                    <textarea
                      rows={2}
                      value={draft.notes}
                      onChange={(e) =>
                        setRubricDrafts((prev) => ({
                          ...prev,
                          [proj.id]: { ...draft, notes: e.target.value },
                        }))
                      }
                      placeholder="Mentor review notes..."
                      className="form-control mt-3 min-h-[3.5rem] py-2 text-sm"
                    />

                    <div className="mt-3 flex flex-col flex-wrap gap-2 sm:flex-row">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleGradeProject(proj, "verified")}
                        className="w-full cursor-pointer sm:w-auto"
                      >
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        Verify &amp; Publish to Transcript
                      </Button>
                      <button
                        type="button"
                        onClick={() => void handleGradeProject(proj, "changes_requested")}
                        className="min-h-10 w-full rounded-[4px] border border-accent/50 px-3 py-1.5 text-sm font-medium text-path-accent hover:bg-[var(--coral-bg)] cursor-pointer sm:min-h-9 sm:w-auto"
                      >
                        Request Changes
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}
    </MentorShell>
  )
}
