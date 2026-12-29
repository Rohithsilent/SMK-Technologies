import { useMemo, useState, type FormEvent } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
} from "lucide-react"
import { OnboardingModal } from "@/components/OnboardingModal"
import { EmptyState, InfoTip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { programs } from "@/data/roadmaps"
import { CodingTestsDashboard } from "@/features/student/CodingTestsDashboard"
import { useStudentData } from "@/features/student/StudentDataContext"
import { StudentLearnPanel } from "@/features/student/StudentLearnPanel"
import { StudentLeetCodePanel } from "@/features/student/StudentLeetCodePanel"
import { StudentShell } from "@/features/student/StudentShell"
import { OA_PROBLEMS } from "@/lib/oaEngine"

type PortalTab = "overview" | "learn" | "leetcode" | "assessments" | "roadmap" | "projects"

function getTabFromPath(pathname: string): PortalTab {
  if (pathname.startsWith("/portal/learn")) return "learn"
  if (pathname.startsWith("/portal/leetcode")) return "leetcode"
  if (pathname.startsWith("/portal/assessments")) return "assessments"
  if (pathname.startsWith("/portal/roadmap")) return "roadmap"
  if (pathname.startsWith("/portal/projects")) return "projects"
  return "overview"
}

export function StudentPortalPage() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const {
    diagnostics,
    verifiedTopicIds,
    oaSubmissions,
    projectSubmissions,
    scheduledOas,
    oaProblems,
    leetcodeCompletions,
    batchSessions,
    sessionAttendance,
    attendancePct,
    certificates,
    completeStudentOnboarding,
    submitCapstoneProject,
    redeemInviteCode,
    checkInSessionAttendance,
  } = useStudentData()

  const activeTab = getTabFromPath(pathname)
  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false)
  const [sessionCodes, setSessionCodes] = useState<Record<string, string>>({})
  const [sessionFeedback, setSessionFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({})
  const [inviteInput, setInviteInput] = useState("")
  const [inviteStatus, setInviteStatus] = useState<{ ok: boolean; message: string } | null>(null)
  const [copiedTranscript, setCopiedTranscript] = useState(false)

  const totalProblemCount = useMemo(() => {
    const seen = new Set(oaProblems.map((p) => p.id))
    return oaProblems.length + OA_PROBLEMS.filter((p) => !seen.has(p.id)).length
  }, [oaProblems])

  const [capTrack, setCapTrack] = useState<"web-development" | "machine-learning">("web-development")
  const [capTitle, setCapTitle] = useState("")
  const [capRepo, setCapRepo] = useState("")
  const [capLive, setCapLive] = useState("")
  const [capError, setCapError] = useState("")
  const [capSuccess, setCapSuccess] = useState("")
  const [capSubmitting, setCapSubmitting] = useState(false)

  async function handleRedeemInvite(e: FormEvent) {
    e.preventDefault()
    const outcome = await redeemInviteCode(inviteInput)
    setInviteStatus(outcome)
    if (outcome.ok) setInviteInput("")
  }

  async function handleCapstoneSubmit(e: FormEvent) {
    e.preventDefault()
    setCapError("")
    setCapSuccess("")
    const cleanTitle = capTitle.trim()
    const cleanRepo = capRepo.trim()
    const cleanLive = capLive.trim()

    if (cleanTitle.length < 3) {
      setCapError("Enter a clear project title (at least 3 characters).")
      return
    }
    if (!/^https?:\/\/.+/.test(cleanRepo) || !/^https?:\/\/.+/.test(cleanLive)) {
      setCapError("Provide valid https:// links for both your GitHub repository and live deployment.")
      return
    }

    setCapSubmitting(true)
    try {
      await submitCapstoneProject({
        programSlug: capTrack,
        title: cleanTitle,
        repoUrl: cleanRepo,
        liveUrl: cleanLive,
      })
      setCapTitle("")
      setCapRepo("")
      setCapLive("")
      setCapSuccess(
        "Capstone submitted for 3-part mentor rubric verification (Architecture, Edge Cases, Deployment).",
      )
    } finally {
      setCapSubmitting(false)
    }
  }

  const transcriptHandle = profile?.handle ?? ""
  const latestDiag = diagnostics[diagnostics.length - 1] ?? null
  const latestDiagScore = latestDiag?.overallScore ?? null
  const passedOaCount = useMemo(
    () => new Set(oaSubmissions.filter((s) => s.status === "passed").map((s) => s.problemId)).size,
    [oaSubmissions],
  )
  const totalTopicsAllTracks = useMemo(
    () =>
      programs.reduce(
        (sum, p) => sum + p.stages.reduce((acc, st) => acc + st.topics.length, 0),
        0,
      ),
    [],
  )

  async function copyTranscriptLink() {
    if (!transcriptHandle) return
    const url = `${window.location.origin}/verify/${transcriptHandle}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedTranscript(true)
      window.setTimeout(() => setCopiedTranscript(false), 2200)
    } catch {
      setCopiedTranscript(false)
    }
  }

  const TAB_TITLES: Record<PortalTab, string> = {
    overview: "Overview",
    learn: "Interactive Lessons",
    leetcode: "LeetCode Tracker",
    assessments: "Coding Tests",
    roadmap: "Verified Roadmap",
    projects: "My Projects",
  }

  return (
    <StudentShell
      activePath={pathname}
      title={TAB_TITLES[activeTab]}
      banner={
        profile && !profile.onboardingComplete && activeTab === "overview" ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border border-accent/40 bg-[var(--coral-bg)] px-4 py-2.5 text-sm">
            <p className="font-medium text-foreground">
              Finish Roll No, Branch &amp; Batch Code
            </p>
            <button
              type="button"
              onClick={() => navigate("/portal/profile")}
              className="shrink-0 rounded-[4px] bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground hover:bg-[var(--coral-fill)] hover:text-white cursor-pointer"
            >
              Open Profile
            </button>
          </div>
        ) : undefined
      }
      onNavigate={(href) => navigate(href)}
    >

      {activeTab === "overview" && (
        <div className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="editorial-panel border p-5">
              <p className="font-mono text-[13px] text-muted-foreground">
                Diagnostic Readiness
              </p>
              <p className="mt-2 font-display text-4xl text-foreground tabular-nums">
                {latestDiagScore !== null ? `${latestDiagScore}%` : "—"}
              </p>
              {latestDiag?.readinessBand && (
                <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                  {latestDiag.readinessBand}
                  {typeof latestDiag.estimatedWeeks === "number"
                    ? latestDiag.estimatedWeeks === 0
                      ? " · Ready now"
                      : ` · ~${latestDiag.estimatedWeeks} wks prep`
                    : ""}
                </p>
              )}
              <button
                type="button"
                onClick={() => navigate("/diagnostic")}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-path-accent hover:underline cursor-pointer"
              >
                {latestDiagScore !== null ? "Retake diagnostic" : "Take adaptive diagnostic"}{" "}
                <ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </div>

            <div className="editorial-panel border p-5">
              <p className="font-mono text-[13px] text-muted-foreground">
                Verified Roadmap Topics
              </p>
              <p className="mt-2 font-display text-4xl text-foreground tabular-nums">
                {verifiedTopicIds.size}
                <span className="text-lg text-muted-foreground">/{totalTopicsAllTracks}</span>
              </p>
              <button
                type="button"
                onClick={() => navigate("/portal/roadmap")}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-path-accent hover:underline cursor-pointer"
              >
                Verify more topics <ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </div>

            <div className="editorial-panel border p-5">
              <p className="font-mono text-[13px] text-muted-foreground">
                Coding Tests Solved
              </p>
              <p className="mt-2 font-display text-4xl text-foreground tabular-nums">
                {passedOaCount}
                <span className="text-lg text-muted-foreground">/{totalProblemCount}</span>
              </p>
              <button
                type="button"
                onClick={() => navigate("/portal/assessments")}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-path-accent hover:underline cursor-pointer"
              >
                Open Coding Tests <ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </div>

            <div className="editorial-panel border p-5">
              <p className="font-mono text-[13px] text-muted-foreground">
                LeetCode Solved
              </p>
              <p className="mt-2 font-display text-4xl text-foreground tabular-nums">
                {profile?.leetcodeVerified
                  ? Math.max(profile.leetcodeStats?.total ?? 0, leetcodeCompletions.length)
                  : leetcodeCompletions.length}
              </p>
              <button
                type="button"
                onClick={() => navigate("/portal/leetcode")}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-path-accent hover:underline cursor-pointer"
              >
                Open LeetCode Tracker <ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="editorial-panel border p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Calendar className="size-4 text-path-accent" aria-hidden="true" />
                  <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
                    Attendance
                  </h2>
                </div>
                <span className="border border-border bg-secondary/40 px-2.5 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                  {attendancePct}%
                </span>
              </div>

              {batchSessions.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  No live mentorship sessions created for your cohort yet.
                </p>
              ) : (
                <div className="mt-3 grid gap-2.5">
                  {batchSessions.slice(0, 3).map((sess) => {
                    const marked = sessionAttendance.find((a) => a.sessionId === sess.id)
                    const fb = sessionFeedback[sess.id]
                    return (
                      <div key={sess.id} className="border border-border/80 bg-background/50 p-3.5 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-foreground">{sess.title}</p>
                            <p className="font-mono text-xs text-muted-foreground">
                              {sess.sessionDate} · {sess.active ? "Check-In Open" : "Closed"}
                            </p>
                          </div>
                          {marked ? (
                            <span className="inline-flex items-center gap-1 rounded-[3px] border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-semibold uppercase text-[var(--success-ink)]">
                              <CheckCircle2 className="size-3" aria-hidden="true" /> {marked.status}
                            </span>
                          ) : sess.active ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                value={sessionCodes[sess.id] ?? ""}
                                onChange={(e) =>
                                  setSessionCodes((prev) => ({ ...prev, [sess.id]: e.target.value }))
                                }
                                placeholder="6-char code"
                                className="form-control w-28 py-1 font-mono text-[13px] uppercase"
                              />
                              <Button
                                type="button"
                                size="sm"
                                className="cursor-pointer"
                                onClick={async () => {
                                  const res = await checkInSessionAttendance(
                                    sess.id,
                                    sessionCodes[sess.id] ?? "",
                                  )
                                  setSessionFeedback((prev) => ({
                                    ...prev,
                                    [sess.id]: { ok: res.ok, msg: res.message },
                                  }))
                                }}
                              >
                                Check In
                              </Button>
                            </div>
                          ) : null}
                        </div>
                        {fb && (
                          <p
                            className={`mt-2 font-mono text-[13px] ${fb.ok ? "text-[var(--success-ink)]" : "text-path-accent"
                              }`}
                          >
                            {fb.msg}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="editorial-panel border p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Award className="size-4 text-path-accent" aria-hidden="true" />
                  <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
                    Certificates
                  </h2>
                  <span className="border border-border bg-secondary/40 px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                    {certificates.length}
                  </span>
                </div>
                {transcriptHandle && (
                  <button
                    type="button"
                    onClick={copyTranscriptLink}
                    className="inline-flex items-center gap-1 font-mono text-[13px] text-path-accent hover:underline cursor-pointer"
                  >
                    {copiedTranscript ? <Check className="size-3" /> : <Copy className="size-3" />}
                    {copiedTranscript ? "Copied Link" : `/verify/${transcriptHandle}`}
                  </button>
                )}
              </div>

              {certificates.length === 0 ? (
                <EmptyState
                  icon={Award}
                  title="No certificates yet"
                  help="Clear roadmap checks, timed OAs, and capstone review to earn your signed track certificate."
                  className="mt-3 py-5"
                />
              ) : (
                <div className="mt-3 grid gap-2.5">
                  {certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="flex flex-wrap items-center justify-between gap-2 border border-border/80 bg-background/50 p-3.5 text-sm"
                    >
                      <div>
                        <p className="font-mono text-xs text-[var(--success-ink)]">{cert.id}</p>
                        <p className="mt-0.5 font-semibold text-foreground">{cert.programTitle}</p>
                        <p className="font-mono text-xs text-muted-foreground">{cert.cohortName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/verify/${cert.studentHandle}`)}
                        className="inline-flex items-center gap-1 font-mono text-[13px] text-path-accent hover:underline cursor-pointer"
                      >
                        Verify Credential <ArrowUpRight className="size-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
            <div className="grid gap-5">
              <section className="editorial-panel border p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
                      Scheduled OAs
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/portal/assessments")}
                    className="text-sm font-medium text-path-accent hover:underline cursor-pointer"
                  >
                    Open Simulator →
                  </button>
                </div>

                {scheduledOas.length === 0 ? (
                  <EmptyState
                    icon={Award}
                    title="No scheduled OAs"
                    help="Practice anytime with the built-in OA Problem Bank inside the simulator."
                    className="mt-4 py-5"
                  />
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {scheduledOas.map((oa) => (
                      <div
                        key={oa.id}
                        className="flex flex-wrap items-center justify-between gap-3 border border-border/80 bg-background/50 p-4"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-[13px] text-path-accent">
                            {oa.tier} · {oa.durationMinutes} min
                          </p>
                          <p className="mt-1 text-sm font-semibold text-foreground">{oa.title}</p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => navigate("/portal/assessments")}
                          className="cursor-pointer shrink-0"
                        >
                          Start Round <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="editorial-panel border p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[13px] font-semibold text-path-accent">
                      Curriculum Tracks
                    </p>
                    <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">
                      Roadmap Verification Progress
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/portal/roadmap")}
                    className="text-sm font-medium text-path-accent hover:underline cursor-pointer"
                  >
                    All stages →
                  </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {programs.map((prog) => {
                    const topics = prog.stages.flatMap((s) => s.topics)
                    const verified = topics.filter((t) => verifiedTopicIds.has(t.id)).length
                    const pct = topics.length > 0 ? Math.round((verified / topics.length) * 100) : 0
                    return (
                      <div
                        key={prog.slug}
                        className="flex flex-col justify-between border border-border/80 bg-background/50 p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="font-mono text-[13px] font-semibold uppercase text-path-accent">
                              {prog.shortName}
                            </span>
                            <span className="font-mono text-[13px] text-muted-foreground tabular-nums">
                              {verified}/{topics.length} ({pct}%)
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-foreground">{prog.name}</p>
                          <div className="mt-2.5 h-1.5 w-full bg-border/50">
                            <div
                              className="h-full bg-emerald-500 transition-[width]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/programs/${prog.slug}`)}
                          className="mt-3 inline-flex w-fit items-center gap-1 text-sm font-medium text-foreground hover:text-path-accent cursor-pointer"
                        >
                          Open Roadmap <ArrowUpRight className="size-3" aria-hidden="true" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </section>
            </div>

            <div className="flex flex-col gap-5">
              <section className="editorial-panel border p-5">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
                    Link College Batch
                  </h2>
                  <InfoTip label="Invite code help">
                    Use the invite code issued by your college TPO or SMK Admin to attach scores to your cohort.
                  </InfoTip>
                </div>

                {profile?.inviteCode && (
                  <div className="mt-3 border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 font-mono text-sm text-foreground">
                    Linked Cohort: <strong className="text-[var(--success-ink)]">{profile.inviteCode}</strong>
                  </div>
                )}

                <form onSubmit={handleRedeemInvite} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                  <label htmlFor="cohort-invite-code" className="sr-only">
                    College batch invite code
                  </label>
                  <input
                    id="cohort-invite-code"
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value)}
                    placeholder="e.g. SMK-CSE-2026"
                    className="form-control flex-1 py-2 font-mono text-sm uppercase"
                  />
                  <Button type="submit" className="cursor-pointer shrink-0">
                    <KeyRound className="size-3.5" aria-hidden="true" /> Join Batch
                  </Button>
                </form>

                {inviteStatus && (
                  <p
                    className={`mt-3 text-sm font-medium ${inviteStatus.ok ? "text-[var(--success-ink)]" : "text-path-accent"
                      }`}
                    role="status"
                  >
                    {inviteStatus.message}
                  </p>
                )}
              </section>

              <section className="editorial-panel flex-1 border p-6">
                <p className="font-mono text-[13px] font-semibold text-path-accent">
                  Recent Submissions
                </p>
                <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">
                  OA &amp; Capstone Feed
                </h2>
                {oaSubmissions.length === 0 && projectSubmissions.length === 0 ? (
                  <div className="mt-4 border border-border/70 bg-background/45 p-4 text-sm leading-6 text-muted-foreground">
                    No OA runs or capstones logged yet. Launch the{" "}
                    <button
                      type="button"
                      onClick={() => navigate("/portal/assessments")}
                      className="font-medium text-path-accent hover:underline cursor-pointer"
                    >
                      Coding Tests
                    </button>{" "}
                    or{" "}
                    <button
                      type="button"
                      onClick={() => navigate("/portal/projects")}
                      className="font-medium text-path-accent hover:underline cursor-pointer"
                    >
                      submit a capstone
                    </button>{" "}
                    to build your verified transcript.
                  </div>
                ) : (
                  <div className="mt-4 grid gap-2.5">
                    {oaSubmissions.slice(0, 3).map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between gap-2 border border-border/75 bg-background/50 px-3 py-2.5 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{sub.problemId}</p>
                          <p className="font-mono text-[13px] text-muted-foreground">
                            {sub.language} · {sub.passedCount}/{sub.totalCount} cases
                          </p>
                        </div>
                        <span
                          className={`font-mono text-[13px] font-semibold uppercase ${sub.status === "passed" ? "text-[var(--success-ink)]" : "text-path-accent"
                            }`}
                        >
                          {sub.status}
                        </span>
                      </div>
                    ))}
                    {projectSubmissions.slice(0, 2).map((proj) => (
                      <div
                        key={proj.id}
                        className="flex items-center justify-between gap-2 border border-border/75 bg-background/50 px-3 py-2.5 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{proj.title}</p>
                          <p className="font-mono text-[13px] text-muted-foreground">Capstone</p>
                        </div>
                        <span className="font-mono text-[13px] font-semibold uppercase text-[var(--svg-blue-ink)]">
                          {proj.status.replace("_", " ")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      {activeTab === "learn" && <StudentLearnPanel />}

      {activeTab === "leetcode" && <StudentLeetCodePanel />}

      {activeTab === "assessments" && <CodingTestsDashboard />}

      {activeTab === "roadmap" && (
        <div className="grid gap-5 xl:grid-cols-2">
          {programs.map((prog) => {
            const allTopics = prog.stages.flatMap((s) => s.topics)
            const verified = allTopics.filter((t) => verifiedTopicIds.has(t.id)).length
            const pct = allTopics.length > 0 ? Math.round((verified / allTopics.length) * 100) : 0

            return (
              <section key={prog.slug} className="editorial-panel flex flex-col justify-between border p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[13px] font-semibold text-path-accent">
                      {prog.code} · {prog.duration}
                    </span>
                    <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                      {verified} / {allTopics.length} verified ({pct}%)
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-3xl text-foreground">{prog.name}</h2>
                  <div className="mt-3 h-2 w-full bg-border/50">
                    <div className="h-full bg-emerald-500 transition-[width]" style={{ width: `${pct}%` }} />
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {prog.stages.map((st, idx) => {
                      const stVerified = st.topics.filter((t) => verifiedTopicIds.has(t.id)).length
                      return (
                        <a
                          key={st.id}
                          href={`/programs/${prog.slug}#${st.id}`}
                          onClick={(e) => {
                            e.preventDefault()
                            navigate(`/programs/${prog.slug}#${st.id}`)
                          }}
                          className="flex items-center justify-between gap-2 border border-border/70 bg-background/45 px-3 py-2 text-sm transition-colors hover:border-accent"
                        >
                          <span className="truncate font-medium text-foreground">
                            {String(idx + 1).padStart(2, "0")}. {st.title}
                          </span>
                          <span className="shrink-0 font-mono text-[13px] text-muted-foreground tabular-nums">
                            {stVerified}/{st.topics.length}
                          </span>
                        </a>
                      )
                    })}
                  </div>
                </div>

                <div className="mt-5 border-t border-border/80 pt-4">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => navigate(`/programs/${prog.slug}`)}
                    className="cursor-pointer"
                  >
                    Open {prog.shortName} Roadmap &amp; Verify Checks{" "}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </section>
            )
          })}
        </div>
      )}

      {activeTab === "projects" && (
        <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
          <section className="editorial-panel border p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-3xl text-foreground">
                Submit Capstone
              </h2>
              <InfoTip label="Capstone grading rubric" align="right">
                Graded on 3 axes: Architecture (0–10), Edge Cases (0–10), and Live Deployment (0–10). Verified projects appear on your transcript.
              </InfoTip>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono text-[13px] tabular-nums">
              <div className="border border-border/80 bg-background/45 py-1.5 text-muted-foreground">
                Arch <strong className="text-foreground">/10</strong>
              </div>
              <div className="border border-border/80 bg-background/45 py-1.5 text-muted-foreground">
                Edges <strong className="text-foreground">/10</strong>
              </div>
              <div className="border border-border/80 bg-background/45 py-1.5 text-muted-foreground">
                Deploy <strong className="text-foreground">/10</strong>
              </div>
            </div>

            <form onSubmit={handleCapstoneSubmit} className="mt-5 grid gap-4" noValidate>
              <div className="grid gap-1.5">
                <label htmlFor="cap-track" className="text-sm font-medium text-foreground">
                  Program Track
                </label>
                <select
                  id="cap-track"
                  value={capTrack}
                  onChange={(e) =>
                    setCapTrack(e.target.value as "web-development" | "machine-learning")
                  }
                  className="form-control py-2 text-sm"
                >
                  <option value="web-development">Full-Stack Web Development</option>
                  <option value="machine-learning">AI &amp; Machine Learning</option>
                </select>
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="cap-title" className="text-sm font-medium text-foreground">
                  Project Title
                </label>
                <input
                  id="cap-title"
                  value={capTitle}
                  onChange={(e) => setCapTitle(e.target.value)}
                  placeholder="e.g. Campus Placement Tracker with Role-Based API"
                  className="form-control py-2 text-sm"
                />
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="cap-repo" className="text-sm font-medium text-foreground">
                  GitHub Repository URL
                </label>
                <input
                  id="cap-repo"
                  type="url"
                  value={capRepo}
                  onChange={(e) => setCapRepo(e.target.value)}
                  placeholder="https://github.com/your-handle/campus-tracker"
                  className="form-control py-2 text-sm"
                />
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="cap-live" className="text-sm font-medium text-foreground">
                  Live Deployed URL
                </label>
                <input
                  id="cap-live"
                  type="url"
                  value={capLive}
                  onChange={(e) => setCapLive(e.target.value)}
                  placeholder="https://campus-tracker.vercel.app"
                  className="form-control py-2 text-sm"
                />
              </div>

              {capError && (
                <p className="text-sm font-medium text-path-accent" role="alert">
                  {capError}
                </p>
              )}
              {capSuccess && (
                <p className="text-sm font-medium text-[var(--success-ink)]" role="status">
                  {capSuccess}
                </p>
              )}

              <Button type="submit" disabled={capSubmitting} className="cursor-pointer justify-between">
                {capSubmitting ? "Submitting..." : "Submit for Mentor Verification"}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Button>
            </form>
          </section>

          <section className="editorial-panel flex flex-col justify-between border p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[13px] font-semibold text-path-accent">
                    Your Submissions
                  </p>
                  <h2 className="mt-1 font-display text-3xl text-foreground">
                    Rubric Review History
                  </h2>
                </div>
                {transcriptHandle && (
                  <button
                    type="button"
                    onClick={() => navigate(`/verify/${transcriptHandle}`)}
                    className="text-sm font-medium text-path-accent hover:underline cursor-pointer"
                  >
                    Preview Transcript →
                  </button>
                )}
              </div>

              {projectSubmissions.length === 0 ? (
                <div className="mt-5 grid gap-4">
                  <div className="border border-border/80 bg-background/45 p-5 text-sm leading-6 text-muted-foreground">
                    No capstone projects submitted yet. Submit your GitHub repository and live deployment URL on the left to enter the Mentor Studio review queue.
                  </div>
                  <div className="border border-border/80 bg-background/45 p-5">
                    <p className="font-mono text-[13px] font-semibold text-path-accent">
                      3-Axis Mentor Grading Criteria
                    </p>
                    <ul className="mt-3 grid gap-2 text-sm text-foreground/90">
                      <li className="flex items-center justify-between border-b border-border/60 pb-2">
                        <span>01 · Modular Architecture &amp; Schema Clarity</span>
                        <span className="font-mono text-muted-foreground">0–10 pts</span>
                      </li>
                      <li className="flex items-center justify-between border-b border-border/60 pb-2">
                        <span>02 · Auth, Error Recovery &amp; Edge Cases</span>
                        <span className="font-mono text-muted-foreground">0–10 pts</span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>03 · Live Cloud Deployment &amp; Documentation</span>
                        <span className="font-mono text-muted-foreground">0–10 pts</span>
                      </li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="mt-5 grid gap-3.5">
                  {projectSubmissions.map((proj) => (
                    <div key={proj.id} className="border border-border/80 bg-background/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[13px] text-muted-foreground">
                          {proj.programSlug === "web-development" ? "Full-Stack Web" : "AI & ML"}
                        </span>
                        <span
                          className={`font-mono text-[13px] font-semibold uppercase ${proj.status === "verified"
                            ? "text-[var(--success-ink)]"
                            : proj.status === "changes_requested"
                              ? "text-path-accent"
                              : "text-[var(--svg-blue-ink)]"
                            }`}
                        >
                          {proj.status.replace("_", " ")}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-foreground">{proj.title}</h3>
                      <div className="mt-2 flex flex-wrap gap-4 text-sm text-path-accent">
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          GitHub Repo <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          Live App <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      </div>
                      {proj.status !== "pending" && (
                        <div className="mt-3 border-t border-border/70 pt-3 font-mono text-[13px] text-muted-foreground tabular-nums">
                          Architecture {proj.rubricArchitecture}/10 · Edge Cases{" "}
                          {proj.rubricEdgeCases}/10 · Deployment {proj.rubricDeployment}/10
                          {proj.mentorNotes && (
                            <p className="mt-1.5 font-sans text-sm text-foreground/90">
                              {proj.mentorNotes}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      <OnboardingModal
        open={onboardingModalOpen}
        onClose={() => setOnboardingModalOpen(false)}
        onSubmitOnboarding={completeStudentOnboarding}
      />
    </StudentShell>
  )
}
