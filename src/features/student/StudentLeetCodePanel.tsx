import { useMemo, useState, type FormEvent } from "react"
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  Play,
  RefreshCw,
  ShieldCheck,
} from "lucide-react"
import { InfoTip, StepStrip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { useStudentData } from "@/features/student/StudentDataContext"
import { runSandboxedCode, type CodeRunResult } from "@/lib/codeRunner"
import {
  assignmentTestCases,
  extractLeetCodeSlug,
  type LeetCodeAssignmentRecord,
  type ProgramSlug,
} from "@/lib/lmsContent"

export function StudentLeetCodePanel() {
  const { profile } = useAuth()
  const {
    leetcodeAssignments,
    leetcodeCompletions,
    verifyLeetCodeHandle,
    syncLeetCodeProgress,
    completeLeetCodeViaSandbox,
  } = useStudentData()

  const [handleInput, setHandleInput] = useState(profile?.leetcodeUsername ?? "")
  const [verifyBusy, setVerifyBusy] = useState(false)
  const [syncBusy, setSyncBusy] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [copiedToken, setCopiedToken] = useState(false)
  const [trackFilter, setTrackFilter] = useState<"all" | ProgramSlug>("all")

  const [sandboxOpenId, setSandboxOpenId] = useState<string | null>(null)
  const [sandboxCode, setSandboxCode] = useState("")
  const [sandboxRunning, setSandboxRunning] = useState(false)
  const [sandboxResult, setSandboxResult] = useState<CodeRunResult | null>(null)

  const bioToken = profile?.leetcodeVerificationCode || "SMK-VERIFY"

  const completionByAssignment = useMemo(() => {
    const map = new Map<string, (typeof leetcodeCompletions)[number]>()
    for (const c of leetcodeCompletions) {
      map.set(c.assignmentId, c)
    }
    return map
  }, [leetcodeCompletions])

  const filteredAssignments = useMemo(() => {
    if (trackFilter === "all") return leetcodeAssignments
    return leetcodeAssignments.filter((a) => a.programSlug === trackFilter)
  }, [leetcodeAssignments, trackFilter])

  async function copyBioToken() {
    try {
      await navigator.clipboard.writeText(bioToken)
      setCopiedToken(true)
      window.setTimeout(() => setCopiedToken(false), 2000)
    } catch {
      setCopiedToken(false)
    }
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault()
    if (!handleInput.trim()) return
    setVerifyBusy(true)
    setStatusMessage(null)
    try {
      const res = await verifyLeetCodeHandle(handleInput.trim())
      setStatusMessage({ ok: res.ok, text: res.message })
    } catch (err) {
      setStatusMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Could not connect to LeetCode API proxy.",
      })
    } finally {
      setVerifyBusy(false)
    }
  }

  async function handleSync() {
    setSyncBusy(true)
    setStatusMessage(null)
    try {
      const res = await syncLeetCodeProgress()
      setStatusMessage({ ok: res.ok, text: res.message })
    } catch (err) {
      setStatusMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Could not sync recent AC submissions.",
      })
    } finally {
      setSyncBusy(false)
    }
  }

  function openSandbox(assignment: LeetCodeAssignmentRecord) {
    setSandboxOpenId(assignment.id)
    setSandboxCode(assignment.starterCode || "")
    setSandboxResult(null)
  }

  async function runAssignmentFallback(assignment: LeetCodeAssignmentRecord) {
    const tests = assignmentTestCases(assignment)
    if (tests.length === 0) return
    setSandboxRunning(true)
    const res = await runSandboxedCode({
      language: assignment.starterLanguage || "python",
      code: sandboxCode,
      functionName: assignment.functionName || "solve",
      testCases: tests,
    })
    setSandboxResult(res)
    setSandboxRunning(false)
    if (res.allPassed) {
      await completeLeetCodeViaSandbox(assignment)
      setStatusMessage({
        ok: true,
        text: `Verified "${assignment.title}" via SMK Runner fallback!`,
      })
    }
  }

  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-[0.85fr_1.15fr]">
      <div className="flex min-w-0 flex-col gap-5">
        <section className="editorial-panel min-w-0 border p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
                LeetCode Sync
              </h2>
              <InfoTip label="Bio verification steps">
                Open leetcode.com/profile → Edit About Me → paste the token → click Verify. You can remove the token afterward.
              </InfoTip>
            </div>
            {profile?.leetcodeVerified && (
              <span className="inline-flex items-center gap-1 rounded-[3px] border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-[var(--success-ink)]">
                <CheckCircle2 className="size-3" aria-hidden="true" /> Verified
              </span>
            )}
          </div>

          <StepStrip
            className="mt-3"
            activeIndex={profile?.leetcodeVerified ? 3 : copiedToken ? 1 : 0}
            steps={[
              { label: "Copy code" },
              { label: "Paste in bio" },
              { label: "Verify" },
            ]}
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-border bg-secondary/40 px-3 py-2">
            <code className="min-w-0 break-all font-mono text-sm font-bold text-foreground">{bioToken}</code>
            <button
              type="button"
              onClick={() => void copyBioToken()}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 font-mono text-[13px] text-path-accent hover:underline cursor-pointer"
            >
              {copiedToken ? <Check className="size-3" /> : <Copy className="size-3" />}
              {copiedToken ? "Copied" : "Copy"}
            </button>
          </div>

          <form onSubmit={(e) => void handleVerify(e)} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              value={handleInput}
              onChange={(e) => setHandleInput(e.target.value)}
              placeholder="LeetCode username (e.g. neetcodedev)"
              className="form-control min-w-0 flex-1 py-2 font-mono text-sm"
              required
            />
            <Button type="submit" size="sm" disabled={verifyBusy} className="w-full shrink-0 cursor-pointer sm:w-auto">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              {verifyBusy ? "Checking..." : "Verify Handle"}
            </Button>
          </form>

          {statusMessage && (
            <p
              className={`mt-3 text-sm font-medium ${statusMessage.ok ? "text-[var(--success-ink)]" : "text-path-accent"}`}
              role="status"
            >
              {statusMessage.text}
            </p>
          )}

          {profile?.leetcodeStats && (
            <div className="mt-5 border-t border-border/80 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 truncate font-mono text-xs font-semibold text-muted-foreground">
                  Synced Stats · @{profile.leetcodeUsername}
                </p>
                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={() => void handleSync()}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-[3px] border border-border px-2.5 py-1 font-mono text-xs text-foreground hover:border-accent cursor-pointer disabled:opacity-60 sm:min-h-8 sm:text-[13px]"
                >
                  <RefreshCw className={`size-3 ${syncBusy ? "animate-spin" : ""}`} aria-hidden="true" />
                  {syncBusy ? "Syncing..." : "Sync Last 20 ACs"}
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-center font-mono sm:grid-cols-4">
                <div className="border border-border/80 bg-background/50 p-2.5">
                  <p className="text-xs text-[var(--success-ink)]">EASY</p>
                  <p className="mt-0.5 text-lg font-bold text-foreground tabular-nums">
                    {profile.leetcodeStats.easy}
                  </p>
                </div>
                <div className="border border-border/80 bg-background/50 p-2.5">
                  <p className="text-xs text-amber-500">MED</p>
                  <p className="mt-0.5 text-lg font-bold text-foreground tabular-nums">
                    {profile.leetcodeStats.medium}
                  </p>
                </div>
                <div className="border border-border/80 bg-background/50 p-2.5">
                  <p className="text-xs text-path-accent">HARD</p>
                  <p className="mt-0.5 text-lg font-bold text-foreground tabular-nums">
                    {profile.leetcodeStats.hard}
                  </p>
                </div>
                <div className="border border-border/80 bg-background/50 p-2.5">
                  <p className="text-xs text-muted-foreground">TOTAL</p>
                  <p className="mt-0.5 text-lg font-bold text-foreground tabular-nums">
                    {profile.leetcodeStats.total}
                  </p>
                </div>
              </div>
            </div>
          )}

          {profile?.leetcodeVerified && !profile.leetcodeStats && (
            <div className="mt-4">
              <Button
                type="button"
                size="sm"
                disabled={syncBusy}
                onClick={() => void handleSync()}
                className="w-full cursor-pointer"
              >
                <RefreshCw className={`size-3.5 ${syncBusy ? "animate-spin" : ""}`} aria-hidden="true" />
                Sync Recent LeetCode ACs
              </Button>
            </div>
          )}
        </section>
      </div>

      <section className="editorial-panel min-w-0 border p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div>
            <p className="font-mono text-[13px] font-semibold text-path-accent">
              Faculty-Assigned Problem Sheet
            </p>
            <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">
              Cohort LeetCode Queue ({leetcodeCompletions.length}/{leetcodeAssignments.length} Verified)
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["all", "dsa", "python", "web-development"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTrackFilter(t)}
                className={`min-h-10 rounded-[3px] border px-3 py-1 font-mono text-xs uppercase cursor-pointer sm:min-h-8 sm:px-2.5 ${
                  trackFilter === t
                    ? "border-accent bg-[var(--coral-bg)] text-foreground"
                    : "border-border text-muted-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {filteredAssignments.length === 0 ? (
          <div className="mt-4 border border-border/75 bg-background/45 p-6 text-center text-sm text-muted-foreground">
            No LeetCode problems have been assigned to your cohort yet.
          </div>
        ) : (
          <div className="mt-4 grid gap-3">
            {filteredAssignments.map((item) => {
              const slug = extractLeetCodeSlug(item.slug)
              const completion = completionByAssignment.get(item.id)
              const hasFallbackRunner = assignmentTestCases(item).length > 0 && Boolean(item.starterCode)
              const sandboxExpanded = sandboxOpenId === item.id

              return (
                <div key={item.id} className="border border-border/80 bg-background/50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <span
                          className={
                            item.difficulty === "Easy"
                              ? "text-[var(--success-ink)] font-semibold"
                              : item.difficulty === "Medium"
                                ? "text-amber-500 font-semibold"
                                : "text-path-accent font-semibold"
                          }
                        >
                          {item.difficulty}
                        </span>
                        <span className="text-muted-foreground">· {item.programSlug}</span>
                        {item.dueDate && <span className="text-muted-foreground">· Due {item.dueDate}</span>}
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-foreground">{item.title}</h3>
                      {item.notes && (
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      {completion ? (
                        <span className="inline-flex items-center gap-1 rounded-[3px] border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-[var(--success-ink)]">
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                          {completion.verifiedVia === "leetcode_graphql" ? "Synced via LeetCode" : "Verified in SMK Lab"}
                        </span>
                      ) : (
                        <span className="font-mono text-xs uppercase text-muted-foreground">Pending</span>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`https://leetcode.com/problems/${slug}/`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-10 items-center gap-1 rounded-[3px] border border-border px-2.5 py-1 font-mono text-xs text-path-accent hover:border-accent sm:min-h-8 sm:text-[13px]"
                        >
                          Solve on LeetCode <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                        {hasFallbackRunner && !completion && (
                          <button
                            type="button"
                            onClick={() =>
                              sandboxExpanded ? setSandboxOpenId(null) : openSandbox(item)
                            }
                            className="inline-flex min-h-10 items-center gap-1 rounded-[3px] border border-border px-2.5 py-1 font-mono text-xs text-foreground hover:border-accent cursor-pointer sm:min-h-8 sm:text-[13px]"
                          >
                            <Code2 className="size-3" aria-hidden="true" />
                            {sandboxExpanded ? "Close Runner" : "Verify Older Solve"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {sandboxExpanded && (
                    <div className="mt-3 border-t border-border/80 pt-3">
                      <p className="mb-2 font-mono text-xs text-muted-foreground">
                        Fallback check ({item.starterLanguage || "python"})
                      </p>
                      <textarea
                        value={sandboxCode}
                        onChange={(e) => setSandboxCode(e.target.value)}
                        spellCheck={false}
                        className="h-44 w-full overflow-x-auto whitespace-pre bg-[var(--terminal-surface)] p-3 font-mono text-base text-[var(--terminal-ink)] outline-none sm:text-sm"
                      />
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 font-mono text-[13px]">
                          {sandboxResult && !sandboxResult.compileError && (
                            <span className={sandboxResult.allPassed ? "text-[var(--success-ink)]" : "text-path-accent"}>
                              {sandboxResult.passedCount}/{sandboxResult.totalCount} cases passed
                            </span>
                          )}
                          {sandboxResult?.compileError && (
                            <span className="break-words text-path-accent">{sandboxResult.compileError}</span>
                          )}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          disabled={sandboxRunning}
                          onClick={() => void runAssignmentFallback(item)}
                          className="cursor-pointer"
                        >
                          <Play className="size-3" aria-hidden="true" />
                          {sandboxRunning ? "Running..." : "Run & Verify"}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
