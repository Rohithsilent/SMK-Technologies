import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  FilterX,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react"
import { EmptyState, InfoTip, StepStrip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { useStudentData } from "@/features/student/StudentDataContext"
import { runSandboxedCode, type CodeRunResult } from "@/lib/codeRunner"
import {
  assignmentTestCases,
  extractLeetCodeSlug,
  formatRelativeSyncTime,
  type LeetCodeAssignmentRecord,
  type ProgramSlug,
} from "@/lib/lmsContent"

const AUTO_SYNC_STALE_MS = 5 * 60_000
const CLIENT_COOLDOWN_SEC = 30

type StatusFilter = "all" | "pending" | "verified"
type DifficultyFilter = "all" | "Easy" | "Medium" | "Hard"

const TRACK_CHIPS: { id: "all" | ProgramSlug; label: string }[] = [
  { id: "all", label: "All" },
  { id: "dsa", label: "DSA" },
  { id: "python", label: "Python" },
  { id: "web-development", label: "Full-Stack" },
  { id: "machine-learning", label: "AI / ML" },
]

export function StudentLeetCodePanel() {
  const { profile } = useAuth()
  const {
    leetcodeAssignments,
    leetcodeCompletions,
    verifyLeetCodeHandle,
    syncLeetCodeProgress,
    completeLeetCodeViaSandbox,
  } = useStudentData()

  const isVerified = Boolean(profile?.leetcodeVerified && profile?.leetcodeUsername)
  const [editingHandle, setEditingHandle] = useState(false)
  const [handleInput, setHandleInput] = useState(profile?.leetcodeUsername ?? "")
  const [verifyBusy, setVerifyBusy] = useState(false)
  const [syncBusy, setSyncBusy] = useState(false)
  const [checkingAssignmentId, setCheckingAssignmentId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [copiedToken, setCopiedToken] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const [trackFilter, setTrackFilter] = useState<"all" | ProgramSlug>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("all")
  const [searchQuery, setSearchQuery] = useState("")

  const [sandboxOpenId, setSandboxOpenId] = useState<string | null>(null)
  const [sandboxCode, setSandboxCode] = useState("")
  const [sandboxRunning, setSandboxRunning] = useState(false)
  const [sandboxResult, setSandboxResult] = useState<CodeRunResult | null>(null)

  const autoSyncedRef = useRef(false)
  const bioToken = profile?.leetcodeVerificationCode || "SMK-VERIFY"

  // Tick relative time & cooldown display every second when cooling down, otherwise every 30s.
  const lastSyncedIso = profile?.leetcodeStats?.lastSyncedAt
  const lastSyncedMs = lastSyncedIso ? Date.parse(lastSyncedIso) : 0
  const cooldownLeftSec =
    Number.isFinite(lastSyncedMs) && lastSyncedMs > 0
      ? Math.max(0, Math.ceil((CLIENT_COOLDOWN_SEC * 1000 - (nowMs - lastSyncedMs)) / 1000))
      : 0

  useEffect(() => {
    const intervalMs = cooldownLeftSec > 0 ? 1000 : 30_000
    const timer = window.setInterval(() => setNowMs(Date.now()), intervalMs)
    return () => window.clearInterval(timer)
  }, [cooldownLeftSec])

  // Auto-sync once per visit if handle is verified and stats are older than 5 minutes.
  useEffect(() => {
    if (!isVerified || autoSyncedRef.current) return
    const stale =
      !lastSyncedMs || !Number.isFinite(lastSyncedMs) || Date.now() - lastSyncedMs > AUTO_SYNC_STALE_MS
    if (!stale) return
    autoSyncedRef.current = true
    setSyncBusy(true)
    void syncLeetCodeProgress()
      .then((res) => {
        if (res.ok && res.matchedCount > 0) {
          setStatusMessage({ ok: true, text: res.message })
        }
      })
      .finally(() => {
        setSyncBusy(false)
        setNowMs(Date.now())
      })
  }, [isVerified, lastSyncedMs, syncLeetCodeProgress])

  const completionByAssignment = useMemo(() => {
    const map = new Map<string, (typeof leetcodeCompletions)[number]>()
    for (const c of leetcodeCompletions) {
      map.set(c.assignmentId, c)
    }
    return map
  }, [leetcodeCompletions])

  const verifiedCount = useMemo(
    () => leetcodeAssignments.filter((a) => completionByAssignment.has(a.id)).length,
    [leetcodeAssignments, completionByAssignment],
  )
  const completionPct =
    leetcodeAssignments.length > 0
      ? Math.round((verifiedCount / leetcodeAssignments.length) * 100)
      : 0

  const filteredAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return leetcodeAssignments.filter((a) => {
      if (trackFilter !== "all" && a.programSlug !== trackFilter) return false
      if (difficultyFilter !== "all" && a.difficulty !== difficultyFilter) return false
      const done = completionByAssignment.has(a.id)
      if (statusFilter === "pending" && done) return false
      if (statusFilter === "verified" && !done) return false
      if (q) {
        const hay = `${a.title} ${a.slug} ${a.notes} ${a.programSlug}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [
    leetcodeAssignments,
    trackFilter,
    difficultyFilter,
    statusFilter,
    searchQuery,
    completionByAssignment,
  ])

  const hasFilters =
    trackFilter !== "all" ||
    statusFilter !== "all" ||
    difficultyFilter !== "all" ||
    searchQuery.trim() !== ""

  function resetFilters() {
    setTrackFilter("all")
    setStatusFilter("all")
    setDifficultyFilter("all")
    setSearchQuery("")
  }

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
      if (res.ok) {
        setEditingHandle(false)
        setNowMs(Date.now())
      }
    } catch (err) {
      setStatusMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Could not connect to LeetCode API proxy.",
      })
    } finally {
      setVerifyBusy(false)
    }
  }

  async function handleSync(assignmentId?: string) {
    if (syncBusy) return
    if (cooldownLeftSec > 0) {
      setStatusMessage({
        ok: false,
        text: `Recently synced. Wait ${cooldownLeftSec}s before checking again.`,
      })
      return
    }
    setSyncBusy(true)
    if (assignmentId) setCheckingAssignmentId(assignmentId)
    setStatusMessage(null)
    try {
      const res = await syncLeetCodeProgress()
      if (assignmentId && res.ok) {
        const target = leetcodeAssignments.find((a) => a.id === assignmentId)
        const targetSlug = target ? extractLeetCodeSlug(target.slug) : ""
        const found = Boolean(targetSlug && res.result?.matchedSlugs?.includes(targetSlug))
        setStatusMessage({
          ok: found,
          text: found
            ? `Verified "${target?.title}" from your latest LeetCode ACs!`
            : `"${target?.title}" not found in your last 20 Accepted submissions yet. Submit it on LeetCode and retry.`,
        })
      } else {
        setStatusMessage({ ok: res.ok, text: res.message })
      }
    } catch (err) {
      setStatusMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Could not sync recent AC submissions.",
      })
    } finally {
      setSyncBusy(false)
      setCheckingAssignmentId(null)
      setNowMs(Date.now())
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

  const stats = profile?.leetcodeStats
  const statsTotal = stats ? Math.max(1, stats.easy + stats.medium + stats.hard) : 1
  const easyPct = stats ? Math.round((stats.easy / statsTotal) * 100) : 0
  const medPct = stats ? Math.round((stats.medium / statsTotal) * 100) : 0
  const hardPct = stats ? Math.max(0, 100 - easyPct - medPct) : 0

  const showSetupForm = !isVerified || editingHandle

  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-[0.82fr_1.18fr]">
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
            {isVerified && !editingHandle && (
              <span className="inline-flex items-center gap-1 rounded-[3px] border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-[var(--success-ink)]">
                <CheckCircle2 className="size-3" aria-hidden="true" /> Verified
              </span>
            )}
          </div>

          {showSetupForm ? (
            <>
              <StepStrip
                className="mt-3"
                activeIndex={copiedToken ? 1 : 0}
                steps={[
                  { label: "Copy code" },
                  { label: "Paste in bio" },
                  { label: "Verify" },
                ]}
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-border bg-secondary/40 px-3 py-2">
                <code className="min-w-0 break-all font-mono text-sm font-bold text-foreground">
                  {bioToken}
                </code>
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
                <Button
                  type="submit"
                  size="sm"
                  disabled={verifyBusy}
                  className="w-full shrink-0 cursor-pointer sm:w-auto"
                >
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {verifyBusy ? "Checking..." : "Verify Handle"}
                </Button>
              </form>

              {isVerified && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingHandle(false)
                    setHandleInput(profile?.leetcodeUsername ?? "")
                    setStatusMessage(null)
                  }}
                  className="mt-3 font-mono text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Cancel — keep @{profile?.leetcodeUsername}
                </button>
              )}
            </>
          ) : (
            <div className="mt-4 grid gap-4">
              {/* Clean Verified Handle Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5">
                <a
                  href={`https://leetcode.com/u/${encodeURIComponent(profile!.leetcodeUsername)}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-w-0 items-center gap-1.5 font-mono text-sm font-semibold text-foreground hover:text-path-accent"
                >
                  <span className="truncate">@{profile!.leetcodeUsername}</span>
                  <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setHandleInput(profile?.leetcodeUsername ?? "")
                    setEditingHandle(true)
                    setStatusMessage(null)
                  }}
                  className="shrink-0 font-mono text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Change handle
                </button>
              </div>

              {/* Stats & Segmented Difficulty Bar */}
              {stats && (
                <>
                  <div className="grid grid-cols-2 gap-2 text-center font-mono sm:grid-cols-4">
                    <div data-tone="emerald" className="editorial-kpi p-2.5">
                      <p className="text-[11px] font-semibold text-[var(--success-ink)]">EASY</p>
                      <p className="mt-1 font-display text-3xl leading-none text-foreground tabular-nums">
                        {stats.easy}
                      </p>
                    </div>
                    <div data-tone="blue" className="editorial-kpi p-2.5">
                      <p className="text-[11px] font-semibold text-amber-500">MED</p>
                      <p className="mt-1 font-display text-3xl leading-none text-foreground tabular-nums">
                        {stats.medium}
                      </p>
                    </div>
                    <div data-tone="accent" className="editorial-kpi p-2.5">
                      <p className="text-[11px] font-semibold text-path-accent">HARD</p>
                      <p className="mt-1 font-display text-3xl leading-none text-foreground tabular-nums">
                        {stats.hard}
                      </p>
                    </div>
                    <div className="editorial-kpi p-2.5">
                      <p className="text-[11px] font-semibold text-muted-foreground">TOTAL</p>
                      <p className="mt-1 font-display text-3xl leading-none text-foreground tabular-nums">
                        {stats.total}
                      </p>
                    </div>
                  </div>

                  {stats.easy + stats.medium + stats.hard > 0 && (
                    <div className="grid gap-1">
                      <div className="ws-seg-reveal flex h-2 w-full overflow-hidden bg-border/40" aria-hidden="true">
                        <div className="h-full bg-emerald-500" style={{ width: `${easyPct}%` }} />
                        <div className="h-full bg-amber-500" style={{ width: `${medPct}%` }} />
                        <div className="h-full bg-[var(--coral-fill)]" style={{ width: `${hardPct}%` }} />
                      </div>
                      <div className="flex justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
                        <span>{easyPct}% Easy</span>
                        <span>{medPct}% Med</span>
                        <span>{hardPct}% Hard</span>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Sync Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3">
                <span className="font-mono text-xs text-muted-foreground">
                  Synced {formatRelativeSyncTime(lastSyncedIso, nowMs)}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={syncBusy || cooldownLeftSec > 0}
                  onClick={() => void handleSync()}
                  className="cursor-pointer disabled:cursor-not-allowed"
                >
                  <RefreshCw className={`size-3.5 ${syncBusy ? "animate-spin" : ""}`} aria-hidden="true" />
                  {syncBusy
                    ? "Syncing..."
                    : cooldownLeftSec > 0
                      ? `Sync in ${cooldownLeftSec}s`
                      : "Sync Now"}
                </Button>
              </div>
            </div>
          )}

          {statusMessage && (
            <p
              className={`ws-status-enter mt-3 border px-3 py-2 text-xs font-medium font-mono ${
                statusMessage.ok
                  ? "border-emerald-500/35 bg-emerald-500/10 text-[var(--success-ink)]"
                  : "border-accent/40 bg-[var(--coral-bg)] text-path-accent"
              }`}
              role="status"
            >
              {statusMessage.text}
            </p>
          )}
        </section>
      </div>

      <section className="editorial-panel min-w-0 border p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
              Cohort Queue
            </h2>
          </div>
          <span className="border border-border bg-secondary/40 px-2.5 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
            {verifiedCount}/{leetcodeAssignments.length} · {completionPct}%
          </span>
        </div>

        {/* Completion Progress Bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden bg-border/50" aria-hidden="true">
          <div
            className="ws-meter-x h-full bg-emerald-500"
            style={{ transform: `scaleX(${completionPct / 100})` }}
          />
        </div>

        {/* Filters */}
        {leetcodeAssignments.length > 0 && (
          <div className="mt-3.5 grid gap-2">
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
                  placeholder="Search problems..."
                  aria-label="Search assigned LeetCode problems"
                  className="form-control min-h-9 py-1 pl-8 pr-2.5 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
                {(
                  [
                    ["all", "All"],
                    ["pending", "Pending"],
                    ["verified", "Verified"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStatusFilter(id)}
                    className={`min-h-8 rounded-[3px] border px-2.5 font-mono text-xs cursor-pointer ${
                      statusFilter === id
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by track">
                {TRACK_CHIPS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTrackFilter(t.id)}
                    className={`min-h-7 rounded-[3px] border px-2 font-mono text-[11px] uppercase cursor-pointer ${
                      trackFilter === t.id
                        ? "border-accent bg-[var(--coral-bg)] text-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by difficulty">
                {(["all", "Easy", "Medium", "Hard"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficultyFilter(d)}
                    className={`min-h-7 rounded-[3px] border px-2 font-mono text-[11px] cursor-pointer ${
                      difficultyFilter === d
                        ? "border-accent bg-[var(--coral-bg)] text-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {d === "all" ? "Any Diff" : d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {leetcodeAssignments.length === 0 ? (
          <EmptyState
            icon={Code2}
            title="No problems assigned yet"
            className="mt-4"
          />
        ) : filteredAssignments.length === 0 ? (
          <EmptyState
            icon={FilterX}
            title="No matching problems"
            action={
              hasFilters && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={resetFilters}
                  className="cursor-pointer"
                >
                  Reset filters
                </Button>
              )
            }
            className="mt-4"
          />
        ) : (
          <div className="mt-4 grid gap-3">
            {filteredAssignments.map((item) => {
              const slug = extractLeetCodeSlug(item.slug)
              const completion = completionByAssignment.get(item.id)
              const hasFallbackRunner = assignmentTestCases(item).length > 0 && Boolean(item.starterCode)
              const sandboxExpanded = sandboxOpenId === item.id
              const checkingThis = checkingAssignmentId === item.id

              return (
                <div key={item.id} className="border border-border/80 bg-background/50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <span
                          className={
                            item.difficulty === "Easy"
                              ? "font-semibold text-[var(--success-ink)]"
                              : item.difficulty === "Medium"
                                ? "font-semibold text-amber-500"
                                : "font-semibold text-path-accent"
                          }
                        >
                          {item.difficulty}
                        </span>
                        <span className="text-muted-foreground">· {item.programSlug}</span>
                        {item.dueDate && (
                          <span className="text-muted-foreground">· Due {item.dueDate}</span>
                        )}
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
                          {completion.verifiedVia === "leetcode_graphql" ? "Verified · AC" : "Verified · Lab"}
                        </span>
                      ) : (
                        <span className="font-mono text-xs uppercase text-muted-foreground">Pending</span>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {!completion && isVerified && (
                          <button
                            type="button"
                            disabled={syncBusy || cooldownLeftSec > 0}
                            onClick={() => void handleSync(item.id)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-[3px] border border-border bg-secondary/35 px-2.5 py-1 font-mono text-xs text-foreground hover:border-accent cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed sm:min-h-8"
                          >
                            <RefreshCw
                              className={`size-3 ${checkingThis ? "animate-spin" : ""}`}
                              aria-hidden="true"
                            />
                            {checkingThis ? "Checking..." : "Check AC"}
                          </button>
                        )}
                        <a
                          href={`https://leetcode.com/problems/${slug}/`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-9 items-center gap-1 rounded-[3px] border border-border px-2.5 py-1 font-mono text-xs text-path-accent hover:border-accent sm:min-h-8"
                        >
                          Solve <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                        {hasFallbackRunner && !completion && (
                          <button
                            type="button"
                            onClick={() =>
                              sandboxExpanded ? setSandboxOpenId(null) : openSandbox(item)
                            }
                            className="inline-flex min-h-9 items-center gap-1 rounded-[3px] border border-border px-2.5 py-1 font-mono text-xs text-foreground hover:border-accent cursor-pointer sm:min-h-8"
                          >
                            <Code2 className="size-3" aria-hidden="true" />
                            {sandboxExpanded ? "Close Lab" : "SMK Lab"}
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
                        aria-label={`Fallback code editor for ${item.title}`}
                        className="h-44 w-full overflow-x-auto whitespace-pre bg-[var(--terminal-surface)] p-3 font-mono text-base text-[var(--terminal-ink)] outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset sm:text-sm"
                      />
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 font-mono text-[13px]">
                          {sandboxResult && !sandboxResult.compileError && (
                            <span
                              className={
                                sandboxResult.allPassed
                                  ? "text-[var(--success-ink)]"
                                  : "text-path-accent"
                              }
                            >
                              {sandboxResult.passedCount}/{sandboxResult.totalCount} cases passed
                            </span>
                          )}
                          {sandboxResult?.compileError && (
                            <span className="break-words text-path-accent">
                              {sandboxResult.compileError}
                            </span>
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
