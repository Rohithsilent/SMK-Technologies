import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Code2,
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
import { safeHttpUrl } from "@/lib/firestoreHelpers"
import { OA_PROBLEMS } from "@/lib/oaEngine"
import { getAxisMeta, getWeakAxesFromDiagnostic } from "@/lib/studentDiagnosticHelpers"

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
    cohorts,
    officialDiagnostics,
    latestOfficialDiagnostic,
    latestDiagnostic,
    verifiedTopicIds,
    oaSubmissions,
    projectSubmissions,
    oaProblems,
    lessons,
    completedLessonIds,
    leetcodeAssignments,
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
  const [showChangeBatch, setShowChangeBatch] = useState(false)
  const [copiedTranscript, setCopiedTranscript] = useState(false)
  const [qrCheckInNotice, setQrCheckInNotice] = useState<{ ok: boolean; msg: string } | null>(null)
  const handledQrRef = useRef(false)
  const { search } = useLocation()

  // Auto check-in when student scans the Mentor's rotating projector QR link (/portal?checkIn=...&c=...)
  useEffect(() => {
    if (handledQrRef.current || !profile) return
    const params = new URLSearchParams(search)
    const checkInSessId = params.get("checkIn")
    const checkInCode = params.get("c")
    if (!checkInSessId || !checkInCode) return
    handledQrRef.current = true
    void checkInSessionAttendance(checkInSessId, checkInCode).then((res) => {
      setQrCheckInNotice({ ok: res.ok, msg: res.message })
      navigate("/portal", { replace: true })
    })
  }, [search, profile, checkInSessionAttendance, navigate])

  const nextLessonToResume = useMemo(
    () => lessons.find((l) => !completedLessonIds.has(l.id)) ?? lessons[0],
    [lessons, completedLessonIds],
  )

  const completedLeetCodeIds = useMemo(
    () => new Set(leetcodeCompletions.map((c) => c.assignmentId)),
    [leetcodeCompletions],
  )

  const problemTitleById = useMemo(() => {
    const map = new Map<string, string>()
    for (const p of OA_PROBLEMS) map.set(p.id, p.title)
    for (const p of oaProblems) map.set(p.id, p.title)
    return map
  }, [oaProblems])

  const linkedCohort = cohorts[0]
  const isCohortLinked = Boolean(profile?.cohortId || profile?.inviteCode)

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
    if (outcome.ok) {
      setInviteInput("")
      setShowChangeBatch(false)
    }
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
  const latestDiag = latestOfficialDiagnostic ?? latestDiagnostic ?? null
  const latestDiagScore = latestDiag?.overallScore ?? null
  const prevOfficialDiag = officialDiagnostics[1] ?? null
  const officialDiagDelta =
    latestOfficialDiagnostic && prevOfficialDiag
      ? latestOfficialDiagnostic.overallScore - prevOfficialDiag.overallScore
      : null
  const weakestAxis = latestDiag ? getWeakAxesFromDiagnostic(latestDiag, 1)[0] : null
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
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <div data-tone="accent" className="ws-stagger-item editorial-kpi min-w-0 p-4 sm:p-5" style={{ "--ws-delay": "0ms" } as CSSProperties}>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <p className="font-mono text-xs text-muted-foreground sm:text-[13px]">
                  Diagnostic Readiness
                </p>
                {officialDiagDelta !== null && officialDiagDelta !== 0 && (
                  <span
                    className={`font-mono text-[11px] font-semibold tabular-nums ${
                      officialDiagDelta > 0 ? "text-[var(--success-ink)]" : "text-path-accent"
                    }`}
                  >
                    {officialDiagDelta > 0 ? `+${officialDiagDelta}` : officialDiagDelta}
                  </span>
                )}
              </div>
              <p className="mt-2 font-display text-4xl leading-none text-foreground tabular-nums sm:text-[2.85rem]">
                {latestDiagScore !== null ? `${latestDiagScore}%` : "—"}
              </p>
              {latestDiag && (
                <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground tabular-nums sm:text-xs">
                  {latestDiag.readinessBand ?? "Readiness"}
                  {weakestAxis ? ` · Focus: ${getAxisMeta(weakestAxis).shortLabel}` : ""}
                </p>
              )}
              <button
                type="button"
                onClick={() => navigate("/portal/diagnostic")}
                className="mt-2 inline-flex min-h-9 items-center gap-1 text-left text-xs font-medium text-path-accent hover:underline cursor-pointer sm:mt-3 sm:text-sm"
              >
                {latestDiagScore !== null ? "Open hub" : "Take diagnostic"}{" "}
                <ArrowRight className="size-3 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div data-tone="blue" className="ws-stagger-item editorial-kpi min-w-0 p-4 sm:p-5" style={{ "--ws-delay": "45ms" } as CSSProperties}>
              <p className="font-mono text-xs text-muted-foreground sm:text-[13px]">
                Verified Topics
              </p>
              <p className="mt-2 font-display text-4xl leading-none text-foreground tabular-nums sm:text-[2.85rem]">
                {verifiedTopicIds.size}
                <span className="text-base text-muted-foreground sm:text-lg">/{totalTopicsAllTracks}</span>
              </p>
              <button
                type="button"
                onClick={() => navigate("/portal/roadmap")}
                className="mt-2 inline-flex min-h-9 items-center gap-1 text-left text-xs font-medium text-path-accent hover:underline cursor-pointer sm:mt-3 sm:text-sm"
              >
                Verify more <ArrowRight className="size-3 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div data-tone="emerald" className="ws-stagger-item editorial-kpi min-w-0 p-4 sm:p-5" style={{ "--ws-delay": "90ms" } as CSSProperties}>
              <p className="font-mono text-xs text-muted-foreground sm:text-[13px]">
                Coding Tests
              </p>
              <p className="mt-2 font-display text-4xl leading-none text-foreground tabular-nums sm:text-[2.85rem]">
                {passedOaCount}
                <span className="text-base text-muted-foreground sm:text-lg">/{totalProblemCount}</span>
              </p>
              <button
                type="button"
                onClick={() => navigate("/portal/assessments")}
                className="mt-2 inline-flex min-h-9 items-center gap-1 text-left text-xs font-medium text-path-accent hover:underline cursor-pointer sm:mt-3 sm:text-sm"
              >
                Open tests <ArrowRight className="size-3 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="ws-stagger-item editorial-kpi min-w-0 p-4 sm:p-5" style={{ "--ws-delay": "135ms" } as CSSProperties}>
              <p className="font-mono text-xs text-muted-foreground sm:text-[13px]">
                LeetCode Solved
              </p>
              <p className="mt-2 font-display text-4xl leading-none text-foreground tabular-nums sm:text-[2.85rem]">
                {profile?.leetcodeVerified
                  ? Math.max(profile.leetcodeStats?.total ?? 0, leetcodeCompletions.length)
                  : leetcodeCompletions.length}
              </p>
              <button
                type="button"
                onClick={() => navigate("/portal/leetcode")}
                className="mt-2 inline-flex min-h-9 items-center gap-1 text-left text-xs font-medium text-path-accent hover:underline cursor-pointer sm:mt-3 sm:text-sm"
              >
                Open tracker <ArrowRight className="size-3 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid min-w-0 gap-4 sm:gap-5 xl:grid-cols-2">
            <section className="editorial-panel min-w-0 border p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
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

              {qrCheckInNotice && (
                <div
                  role="status"
                  className={`ws-status-enter mt-3 border px-3 py-2 font-mono text-xs ${
                    qrCheckInNotice.ok
                      ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                      : "border-accent/45 bg-[var(--coral-bg)] text-path-accent"
                  }`}
                >
                  {qrCheckInNotice.msg}
                </div>
              )}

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
                            <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
                              <input
                                value={sessionCodes[sess.id] ?? ""}
                                onChange={(e) =>
                                  setSessionCodes((prev) => ({ ...prev, [sess.id]: e.target.value }))
                                }
                                placeholder="Live 6-char code"
                                className="form-control min-h-10 min-w-0 flex-1 py-1.5 font-mono text-[13px] uppercase sm:w-28 sm:flex-none"
                              />
                              <Button
                                type="button"
                                size="sm"
                                className="shrink-0 cursor-pointer"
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

            <section className="editorial-panel min-w-0 border p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Award className="size-4 text-path-accent" aria-hidden="true" />
                  <h2 className="font-display text-2xl text-foreground sm:text-3xl">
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
                    className="inline-flex min-h-10 max-w-full items-center gap-1 break-all text-left font-mono text-xs text-path-accent hover:underline cursor-pointer sm:text-[13px]"
                  >
                    {copiedTranscript ? <Check className="size-3 shrink-0" /> : <Copy className="size-3 shrink-0" />}
                    <span className="truncate">{copiedTranscript ? "Copied Link" : `/verify/${transcriptHandle}`}</span>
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

          <div className="grid min-w-0 gap-5 xl:grid-cols-[1.35fr_0.65fr]">
            <div className="grid min-w-0 grid-cols-1 gap-5">
              <section className="editorial-panel min-w-0 border p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                      Assigned LeetCode
                    </h2>
                    {leetcodeAssignments.length > 0 && (
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {completedLeetCodeIds.size}/{leetcodeAssignments.length} solved
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/portal/leetcode")}
                    className="inline-flex min-h-10 items-center text-sm font-medium text-path-accent hover:underline cursor-pointer"
                  >
                    Open Sheet →
                  </button>
                </div>

                {leetcodeAssignments.length === 0 ? (
                  <EmptyState
                    icon={Code2}
                    title="No LeetCode assigned yet"
                    help="Mentor-assigned problems appear here once posted for your cohort."
                    action={
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => navigate("/portal/leetcode")}
                        className="cursor-pointer"
                      >
                        Open LeetCode Tracker
                      </Button>
                    }
                    className="mt-4 py-5"
                  />
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {leetcodeAssignments.map((item) => {
                      const solved = completedLeetCodeIds.has(item.id)
                      const diffClass =
                        item.difficulty === "Easy"
                          ? "text-[var(--success-ink)]"
                          : item.difficulty === "Hard"
                            ? "text-path-accent"
                            : "text-[var(--svg-blue-ink)]"
                      return (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 border border-border/80 bg-background/50 p-4"
                        >
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 font-mono text-xs">
                              <span className={diffClass}>{item.difficulty}</span>
                              {item.dueDate && (
                                <span className="text-muted-foreground">· {item.dueDate}</span>
                              )}
                              {solved && (
                                <span className="inline-flex items-center gap-1 text-[var(--success-ink)]">
                                  <CheckCircle2 className="size-3" aria-hidden="true" /> Solved
                                </span>
                              )}
                            </p>
                            <p className="mt-1 truncate text-sm font-semibold text-foreground">
                              {item.title}
                            </p>
                          </div>
                          <a
                            href={`https://leetcode.com/problems/${item.slug}/`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[4px] border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:border-accent hover:text-path-accent"
                          >
                            Solve <ExternalLink className="size-3" aria-hidden="true" />
                          </a>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>

              <section className="editorial-panel min-w-0 border p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
                  <h2 className="min-w-0 font-display text-2xl text-foreground sm:text-3xl">
                    Roadmap Verification Progress
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate("/portal/roadmap")}
                    className="inline-flex min-h-10 shrink-0 items-center text-sm font-medium text-path-accent hover:underline cursor-pointer"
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
                          <div className="mt-2.5 h-1.5 w-full overflow-hidden bg-border/50">
                            <div
                              className="ws-meter-x h-full bg-emerald-500"
                              style={{ transform: `scaleX(${pct / 100})` }}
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

            <div className="flex min-w-0 flex-col gap-5">
              {!isCohortLinked || showChangeBatch ? (
                <section className="editorial-panel min-w-0 border p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                        {isCohortLinked ? "Switch College Batch" : "Link College Batch"}
                      </h2>
                      <InfoTip label="Invite code help">
                        Use the invite code issued by your college TPO or SMK Admin to attach scores to your cohort.
                      </InfoTip>
                    </div>
                    {isCohortLinked && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowChangeBatch(false)
                          setInviteStatus(null)
                        }}
                        className="font-mono text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleRedeemInvite} className="mt-4 flex flex-col gap-2.5 sm:flex-row xl:flex-col 2xl:flex-row">
                    <label htmlFor="cohort-invite-code" className="sr-only">
                      College batch invite code
                    </label>
                    <input
                      id="cohort-invite-code"
                      value={inviteInput}
                      onChange={(e) => setInviteInput(e.target.value)}
                      placeholder="e.g. SMK-CSE-2026"
                      className="form-control min-h-10 min-w-0 flex-1 py-2 font-mono text-sm uppercase"
                    />
                    <Button type="submit" className="w-full shrink-0 cursor-pointer sm:w-auto xl:w-full 2xl:w-auto">
                      <KeyRound className="size-3.5" aria-hidden="true" /> Join Batch
                    </Button>
                  </form>

                  {inviteStatus && (
                    <p
                      className={`ws-status-enter mt-3 text-sm font-medium ${inviteStatus.ok ? "text-[var(--success-ink)]" : "text-path-accent"
                        }`}
                      role="status"
                    >
                      {inviteStatus.message}
                    </p>
                  )}
                </section>
              ) : (
                <section className="editorial-panel min-w-0 border p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                      Course Lessons
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          nextLessonToResume
                            ? `/portal/learn?lesson=${encodeURIComponent(nextLessonToResume.id)}`
                            : "/portal/learn",
                        )
                      }
                      className="inline-flex min-h-9 items-center text-sm font-medium text-path-accent hover:underline cursor-pointer"
                    >
                      {nextLessonToResume && !completedLessonIds.has(nextLessonToResume.id)
                        ? "Resume →"
                        : "Open Lessons →"}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 font-mono text-xs">
                    <span className="min-w-0 truncate text-foreground">
                      <span className="text-[var(--success-ink)]">●</span>{" "}
                      {linkedCohort
                        ? `${linkedCohort.collegeName} — ${linkedCohort.name}`
                        : profile?.inviteCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowChangeBatch(true)}
                      className="shrink-0 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
                      <span>Progress</span>
                      <span className="tabular-nums">
                        {completedLessonIds.size}/{lessons.length} completed
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-border/50">
                      <div
                        className="ws-meter-x h-full bg-emerald-500"
                        style={{
                          transform: `scaleX(${
                            lessons.length > 0
                              ? completedLessonIds.size / lessons.length
                              : 0
                          })`,
                        }}
                      />
                    </div>
                  </div>

                  {lessons.length === 0 ? (
                    <p className="mt-3 text-sm text-muted-foreground">
                      No lessons published yet.
                    </p>
                  ) : (
                    <div className="mt-3 grid gap-2">
                      {lessons.slice(0, 3).map((lesson) => {
                        const done = completedLessonIds.has(lesson.id)
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => navigate(`/portal/learn?lesson=${encodeURIComponent(lesson.id)}`)}
                            className="ws-action-row flex items-center justify-between gap-2 border border-border/75 bg-background/50 px-3 py-2 text-left text-sm hover:border-accent cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-foreground">{lesson.title}</p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                                <span>{lesson.programSlug}</span>
                                {lesson.documentUrl && (
                                  <span className="rounded-[2px] border border-accent/40 bg-[var(--coral-bg)] px-1 text-path-accent">
                                    {(lesson.documentKind ?? "pdf").toUpperCase()}
                                  </span>
                                )}
                                {lesson.videoUrl && (
                                  <span className="rounded-[2px] border border-blue-500/40 bg-blue-500/10 px-1 text-[var(--svg-blue-ink)]">
                                    VIDEO
                                  </span>
                                )}
                              </div>
                            </div>
                            {done && (
                              <CheckCircle2
                                className="size-3.5 shrink-0 text-[var(--success-ink)]"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </section>
              )}

              <section className="editorial-panel flex-1 border p-6">
                <h2 className="border-b border-border/80 pb-3 font-display text-[28px] text-foreground sm:text-3xl">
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
                          <p className="truncate font-semibold text-foreground">
                            {problemTitleById.get(sub.problemId) ?? sub.problemId}
                          </p>
                          <p className="font-mono text-[13px] text-muted-foreground">
                            {sub.language} · {sub.passedCount}/{sub.totalCount} cases
                          </p>
                        </div>
                        <span
                          className={`shrink-0 whitespace-nowrap font-mono text-xs font-semibold uppercase ${sub.status === "passed" ? "text-[var(--success-ink)]" : "text-path-accent"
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
                        <span className="shrink-0 whitespace-nowrap font-mono text-xs font-semibold uppercase text-[var(--svg-blue-ink)]">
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
        <div className="grid min-w-0 gap-4 sm:gap-5 xl:grid-cols-2">
          {programs.map((prog) => {
            const allTopics = prog.stages.flatMap((s) => s.topics)
            const verified = allTopics.filter((t) => verifiedTopicIds.has(t.id)).length
            const pct = allTopics.length > 0 ? Math.round((verified / allTopics.length) * 100) : 0

            return (
              <section key={prog.slug} className="editorial-panel flex min-w-0 flex-col justify-between border p-4 sm:p-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <span className="min-w-0 font-mono text-xs font-semibold text-path-accent sm:text-[13px]">
                      {prog.code} · {prog.duration}
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-mono text-xs font-semibold text-foreground tabular-nums sm:text-sm">
                      {verified}/{allTopics.length} verified ({pct}%)
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl text-foreground sm:text-3xl">{prog.name}</h2>
                  <div className="mt-3 h-2 w-full overflow-hidden bg-border/50">
                    <div
                      className="ws-meter-x h-full bg-emerald-500"
                      style={{ transform: `scaleX(${pct / 100})` }}
                    />
                  </div>

                  <div className="mt-4 grid min-w-0 gap-2 sm:grid-cols-2">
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
                          className="ws-action-row flex min-h-11 min-w-0 items-center justify-between gap-2 border border-border/70 bg-background/45 px-3 py-2 text-sm hover:border-accent sm:min-h-0"
                        >
                          <span className="min-w-0 truncate font-medium text-foreground">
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
                    className="w-full cursor-pointer sm:w-auto"
                  >
                    Open {prog.shortName} Roadmap{" "}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </section>
            )
          })}
        </div>
      )}

      {activeTab === "projects" && (
        <div className="grid min-w-0 gap-5 xl:grid-cols-[0.95fr_1.05fr]">
          <section className="editorial-panel min-w-0 border p-4 sm:p-5">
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
                <p className="ws-status-enter text-sm font-medium text-path-accent" role="alert">
                  {capError}
                </p>
              )}
              {capSuccess && (
                <p className="ws-status-enter text-sm font-medium text-[var(--success-ink)]" role="status">
                  {capSuccess}
                </p>
              )}

              <Button type="submit" disabled={capSubmitting} className="cursor-pointer justify-between">
                {capSubmitting ? "Submitting..." : "Submit for Mentor Verification"}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Button>
            </form>
          </section>

          <section className="editorial-panel flex min-w-0 flex-col justify-between border p-4 sm:p-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="min-w-0 font-display text-2xl text-foreground sm:text-3xl">
                  Rubric Review History
                </h2>
                {transcriptHandle && (
                  <button
                    type="button"
                    onClick={() => navigate(`/verify/${transcriptHandle}`)}
                    className="inline-flex min-h-10 shrink-0 items-center text-sm font-medium text-path-accent hover:underline cursor-pointer"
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
                  {projectSubmissions.map((proj) => {
                    const safeRepo = safeHttpUrl(proj.repoUrl)
                    const safeLive = safeHttpUrl(proj.liveUrl)
                    return (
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
                        {safeRepo && (
                        <a
                          href={safeRepo}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          GitHub Repo <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                        )}
                        {safeLive && (
                        <a
                          href={safeLive}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          Live App <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                        )}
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
                    )
                  })}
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
