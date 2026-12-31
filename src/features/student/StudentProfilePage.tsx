import { useEffect, useMemo, useState, type FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  LogOut,
  Save,
  ShieldCheck,
} from "lucide-react"
import { ActivityHeatmap } from "@/components/ActivityHeatmap"
import { InfoTip, KpiStrip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { programs } from "@/data/roadmaps"
import { useStudentData } from "@/features/student/StudentDataContext"
import { StudentShell } from "@/features/student/StudentShell"
import { computeCodingActivity, getSubmissionMillis } from "@/lib/codingActivity"
import type { BtechYear } from "@/lib/diagnosticEngine"
import { BTECH_BRANCHES, oaRecordToProblem, type BtechBranch } from "@/lib/lmsContent"
import { OA_PROBLEMS } from "@/lib/oaEngine"

const TOTAL_TOPICS = programs.reduce(
  (sum, p) => sum + p.stages.reduce((acc, s) => acc + s.topics.length, 0),
  0,
)

const INPUT_CLASS =
  "w-full rounded-[4px] border border-border bg-background/80 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition-colors focus:border-accent"

const LABEL_CLASS = "mb-1.5 block text-[13px] font-medium text-muted-foreground"

export function StudentProfilePage() {
  const navigate = useNavigate()
  const { profile, logout } = useAuth()
  const {
    diagnostics,
    verifiedTopicIds,
    oaSubmissions,
    oaProblems,
    leetcodeCompletions,
    attendancePct,
    certificates,
    completeStudentOnboarding,
  } = useStudentData()

  const [fullName, setFullName] = useState(profile?.fullName ?? "")
  const [rollNo, setRollNo] = useState(profile?.rollNo ?? "")
  const [branch, setBranch] = useState<BtechBranch>(profile?.branch ?? "CSE")
  const [btechYear, setBtechYear] = useState<BtechYear>(profile?.btechYear ?? "3rd Year")
  const [phone, setPhone] = useState(profile?.phone ?? "")
  const [leetcodeUsername, setLeetcodeUsername] = useState(profile?.leetcodeUsername ?? "")
  const [inviteCode, setInviteCode] = useState(profile?.inviteCode ?? "")
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)
  const [copiedHandle, setCopiedHandle] = useState(false)

  useEffect(() => {
    if (!profile) return
    setFullName(profile.fullName ?? "")
    setRollNo(profile.rollNo ?? "")
    setBranch(profile.branch ?? "CSE")
    setBtechYear(profile.btechYear ?? "3rd Year")
    setPhone(profile.phone ?? "")
    setLeetcodeUsername(profile.leetcodeUsername ?? "")
    setInviteCode(profile.inviteCode ?? "")
  }, [profile])

  const initials = (profile?.fullName || "S")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("")

  const completionFields = [
    Boolean(profile?.fullName?.trim()),
    Boolean(profile?.rollNo?.trim()),
    Boolean(profile?.branch?.trim()),
    Boolean(profile?.btechYear?.trim()),
    Boolean(profile?.inviteCode?.trim()),
    Boolean(profile?.leetcodeVerified),
  ]
  const completedCount = completionFields.filter(Boolean).length
  const completionPct = Math.round((completedCount / completionFields.length) * 100)

  const problemBank = useMemo(() => {
    const live = oaProblems.map((r) => oaRecordToProblem(r))
    const seen = new Set(live.map((p) => p.id))
    return [...live, ...OA_PROBLEMS.filter((p) => !seen.has(p.id))]
  }, [oaProblems])

  const activity = useMemo(
    () => computeCodingActivity(oaSubmissions, problemBank),
    [oaSubmissions, problemBank],
  )

  const recentSubmissions = useMemo(
    () =>
      [...oaSubmissions]
        .sort((a, b) => getSubmissionMillis(b.submittedAt) - getSubmissionMillis(a.submittedAt))
        .slice(0, 6),
    [oaSubmissions],
  )

  const problemTitleById = useMemo(() => {
    const map = new Map<string, string>()
    for (const p of problemBank) map.set(p.id, p.title)
    return map
  }, [problemBank])

  const latestDiag = diagnostics[diagnostics.length - 1] ?? null
  const latestDiagScore = latestDiag?.overallScore ?? null
  const passedOaCount = activity.solvedProblemIds.size
  const totalOaCount = problemBank.length
  const leetcodeSolved = profile?.leetcodeVerified
    ? Math.max(profile.leetcodeStats?.total ?? 0, leetcodeCompletions.length)
    : leetcodeCompletions.length
  const transcriptHandle = profile?.handle ?? ""

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setFeedback(null)
    if (!fullName.trim() || !rollNo.trim()) {
      setFeedback({ ok: false, msg: "Full name and roll number are required." })
      return
    }
    setSaving(true)
    try {
      const res = await completeStudentOnboarding({
        fullName: fullName.trim(),
        rollNo: rollNo.trim().toUpperCase(),
        branch,
        btechYear,
        phone: phone.trim(),
        leetcodeUsername: leetcodeUsername.trim(),
        inviteCode: inviteCode.trim().toUpperCase(),
      })
      setFeedback({ ok: res.ok, msg: res.message })
    } catch (err) {
      setFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : "Could not save profile.",
      })
    } finally {
      setSaving(false)
    }
  }

  async function copyTranscript() {
    if (!transcriptHandle) return
    const url = `${window.location.origin}/verify/${transcriptHandle}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedHandle(true)
      window.setTimeout(() => setCopiedHandle(false), 2200)
    } catch {
      setCopiedHandle(false)
    }
  }

  return (
    <StudentShell
      activePath="/portal/profile"
      title="Profile"
      headerActions={
        <button
          type="button"
          onClick={() => void logout().then(() => navigate("/login"))}
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-border px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-accent hover:text-foreground cursor-pointer"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Sign out
        </button>
      }
      onNavigate={(href) => navigate(href)}
    >
      <div className="grid min-w-0 grid-cols-1 gap-5">
        {/* Identity Summary + Completion Bar */}
        <section className="editorial-panel flex flex-wrap items-center justify-between gap-5 border p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-[2px] bg-[var(--coral-fill)] font-mono text-xl font-semibold text-white">
              {initials || "S"}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-display text-3xl leading-tight text-foreground">
                  {profile?.fullName ?? "Student"}
                </h2>
                <span className="border border-border bg-secondary/40 px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {profile?.cohortId ? "Campus cohort" : "Student"}
                </span>
              </div>
              <p className="mt-0.5 truncate font-mono text-[13px] text-muted-foreground">
                {profile?.email}
              </p>
            </div>
          </div>

          <div className="w-full max-w-xs sm:text-right">
            <div className="flex items-center justify-between text-[13px] font-medium">
              <span className="text-muted-foreground">Profile completion</span>
              <span className="font-mono text-foreground tabular-nums">
                {completedCount}/{completionFields.length} · {completionPct}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden bg-border/50">
              <div
                className={`ws-meter-x ${completionPct === 100 ? "h-full bg-emerald-500" : "h-full bg-accent"}`}
                style={{ transform: `scaleX(${completionPct / 100})` }}
              />
            </div>
          </div>
        </section>

        {/* Compact Progress Strip */}
        <KpiStrip
          items={[
            {
              label: "Diagnostic",
              value: latestDiagScore !== null ? `${latestDiagScore}%` : "—",
              tone: "accent",
            },
            { label: "Topics", value: `${verifiedTopicIds.size}/${TOTAL_TOPICS}` },
            { label: "Coding Tests", value: `${passedOaCount}/${totalOaCount}`, tone: "blue" },
            { label: "LeetCode", value: String(leetcodeSolved), tone: "emerald" },
          ]}
        />

        <ActivityHeatmap
          dailyActivity={activity.dailyActivity}
          totalSubmissions={activity.totalSubmissions}
          activeDays={activity.activeDays}
          currentStreak={activity.currentStreak}
          longestStreak={activity.longestStreak}
          solvedByDifficulty={activity.solvedByDifficulty}
          totalByDifficulty={activity.totalByDifficulty}
        />

        {recentSubmissions.length > 0 && (
          <section className="editorial-panel border p-5" aria-label="Recent coding test submissions">
            <div className="flex items-center justify-between gap-2 border-b border-border/80 pb-3">
              <h2 className="font-display text-2xl text-foreground">Recent Coding Runs</h2>
              <button
                type="button"
                onClick={() => navigate("/portal/assessments")}
                className="inline-flex items-center gap-1 font-mono text-xs font-medium text-path-accent hover:underline cursor-pointer"
              >
                All Problems <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-3 divide-y divide-border/70">
              {recentSubmissions.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => navigate(`/portal/assessments/${sub.problemId}`)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 py-2.5 text-left text-sm transition-colors hover:bg-background/50 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {problemTitleById.get(sub.problemId) ?? sub.problemId}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {sub.language} · {sub.passedCount}/{sub.totalCount} cases · {sub.runtimeMs} ms
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold uppercase ${
                      sub.status === "passed"
                        ? "text-[var(--success-ink)]"
                        : sub.status === "partial"
                          ? "text-[var(--svg-blue-ink)]"
                          : "text-path-accent"
                    }`}
                  >
                    {sub.status}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <div className="grid min-w-0 gap-5 xl:grid-cols-[1.25fr_0.75fr]">
          {/* Editable Academic & Cohort Form */}
          <section className="editorial-panel min-w-0 border p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-4">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
                  Academic Details
                </h2>
                <InfoTip label="Why Roll Number & Batch Code">
                  Matched by your college TPO for attendance, OA reports, and NAAC/NBA records.
                </InfoTip>
              </div>
              {profile?.inviteCode && (
                <span className="border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--success-ink)]">
                  {profile.inviteCode}
                </span>
              )}
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="prof-name" className={LABEL_CLASS}>
                  Full Name *
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="prof-rollno" className={LABEL_CLASS}>
                  Roll Number *
                </label>
                <input
                  id="prof-rollno"
                  type="text"
                  required
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                  placeholder="22R01A0512"
                  className={`${INPUT_CLASS} font-mono uppercase`}
                />
              </div>

              <div>
                <label htmlFor="prof-branch" className={LABEL_CLASS}>
                  Branch *
                </label>
                <select
                  id="prof-branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value as BtechBranch)}
                  className={INPUT_CLASS}
                >
                  {BTECH_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prof-year" className={LABEL_CLASS}>
                  Academic Year *
                </label>
                <select
                  id="prof-year"
                  value={btechYear}
                  onChange={(e) => setBtechYear(e.target.value as BtechYear)}
                  className={INPUT_CLASS}
                >
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="Final Year">Final Year</option>
                </select>
              </div>

              <div>
                <label htmlFor="prof-phone" className={LABEL_CLASS}>
                  Phone
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="prof-lc" className={LABEL_CLASS}>
                  LeetCode Username
                </label>
                <input
                  id="prof-lc"
                  type="text"
                  value={leetcodeUsername}
                  onChange={(e) => setLeetcodeUsername(e.target.value)}
                  placeholder="ananya_codes"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="prof-invite" className={LABEL_CLASS}>
                  Batch Invite Code
                </label>
                <input
                  id="prof-invite"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="SMK-CSE-2026"
                  className={`${INPUT_CLASS} font-mono uppercase`}
                />
              </div>

              {feedback && (
                <div
                  role="status"
                  className={`flex items-center gap-2 border px-3 py-2 text-sm sm:col-span-2 ${
                    feedback.ok
                      ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                      : "border-accent/50 bg-[var(--coral-bg)] text-foreground"
                  }`}
                >
                  {feedback.ok ? (
                    <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="size-4 shrink-0 text-path-accent" aria-hidden="true" />
                  )}
                  <span>{feedback.msg}</span>
                </div>
              )}

              <div className="flex justify-end pt-1 sm:col-span-2">
                <Button type="submit" disabled={saving} className="cursor-pointer">
                  <Save className="size-4" aria-hidden="true" />
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          </section>

          {/* Connected Accounts & Public Credentials */}
          <aside className="flex flex-col gap-4">
            <section className="editorial-panel border p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Code2 className="size-4 text-path-accent" aria-hidden="true" />
                  <h3 className="text-[15px] font-semibold text-foreground">LeetCode</h3>
                </div>
                {profile?.leetcodeVerified ? (
                  <span className="inline-flex items-center gap-1 border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-[var(--success-ink)]">
                    <CheckCircle2 className="size-3.5" aria-hidden="true" /> Verified
                  </span>
                ) : (
                  <span className="border border-border bg-secondary/40 px-2 py-0.5 text-xs text-muted-foreground">
                    Unverified
                  </span>
                )}
              </div>
              <p className="mt-2 font-mono text-[13px] text-muted-foreground">
                {profile?.leetcodeUsername || "Not linked"}
              </p>
              <button
                type="button"
                onClick={() => navigate("/portal/leetcode")}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-path-accent hover:underline cursor-pointer"
              >
                Manage sync <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </button>
            </section>

            <section className="editorial-panel border p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="size-4 text-path-accent" aria-hidden="true" />
                  <h3 className="text-[15px] font-semibold text-foreground">Transcript</h3>
                </div>
                <span className="border border-border bg-secondary/40 px-2 py-0.5 font-mono text-xs text-foreground tabular-nums">
                  {certificates.length} cert{certificates.length === 1 ? "" : "s"}
                </span>
              </div>
              {transcriptHandle ? (
                <>
                  <p className="mt-2 truncate font-mono text-[13px] text-muted-foreground">
                    /verify/{transcriptHandle}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void copyTranscript()}
                      className="inline-flex items-center gap-1.5 rounded-[4px] border border-border px-3 py-1.5 text-[13px] font-medium text-foreground hover:border-accent cursor-pointer"
                    >
                      {copiedHandle ? (
                        <Check className="size-3.5 text-[var(--success-ink)]" aria-hidden="true" />
                      ) : (
                        <Copy className="size-3.5" aria-hidden="true" />
                      )}
                      {copiedHandle ? "Copied" : "Copy link"}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/verify/${transcriptHandle}`)}
                      className="inline-flex items-center gap-1.5 rounded-[4px] border border-border px-3 py-1.5 text-[13px] font-medium text-path-accent hover:border-accent cursor-pointer"
                    >
                      Open <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">Pending handle</p>
              )}
            </section>

            <section className="editorial-panel flex items-center justify-between gap-2 border p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-path-accent" aria-hidden="true" />
                <span className="text-[15px] font-semibold text-foreground">Attendance</span>
              </div>
              <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
                {attendancePct}%
              </span>
            </section>
          </aside>
        </div>
      </div>
    </StudentShell>
  )
}
