import { useState, type FormEvent } from "react"
import { Award, Calendar, CheckCircle2, MessageSquare, Plus, QrCode } from "lucide-react"
import { EmptyState } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { AttendanceQrModal } from "@/features/mentor/AttendanceQrModal"
import { useMentorData } from "@/features/mentor/MentorDataContext"
import type { BatchSessionRecord, ProgramSlug } from "@/lib/lmsContent"

function generateSessionCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let out = ""
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

export function MentorOperationsPanel({ onNotice }: { onNotice: (msg: string) => void }) {
  const {
    colleges,
    cohorts,
    batchSessions,
    cohortTelemetry,
    cohortAttendanceRecords,
    topicDoubts,
    certificates,
    createBatchSession,
    setBatchSessionActive,
    closeAndMarkRemainingAbsent,
    markStudentAttendance,
    replyTopicDoubt,
    issueCertificate,
  } = useMentorData()

  const [sessCohortId, setSessCohortId] = useState("")
  const [sessTitle, setSessTitle] = useState("")
  const [sessDate, setSessDate] = useState(new Date().toISOString().slice(0, 10))
  const [selectedSessionId, setSelectedSessionId] = useState("")
  const [qrSession, setQrSession] = useState<BatchSessionRecord | null>(null)
  const [confirmCloseId, setConfirmCloseId] = useState<string | null>(null)
  const [closingBusy, setClosingBusy] = useState(false)
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [certStudentUid, setCertStudentUid] = useState("")
  const [certProgramSlug, setCertProgramSlug] = useState<ProgramSlug>("dsa")
  const [certProgramTitle, setCertProgramTitle] = useState("DSA & Competitive Placement Track")

  async function handleCreateSession(e: FormEvent) {
    e.preventDefault()
    const targetCohort = cohorts.find((c) => c.id === sessCohortId) ?? cohorts[0]
    const targetCollegeId = targetCohort?.collegeId || colleges[0]?.id
    if (!targetCollegeId || !targetCohort) {
      onNotice("Ask an Admin to register a partner College & Cohort before launching sessions.")
      return
    }
    const fallbackCode = generateSessionCode()
    try {
      const id = await createBatchSession({
        collegeId: targetCollegeId,
        cohortId: targetCohort.id,
        title: sessTitle.trim(),
        sessionDate: sessDate,
        checkInCode: fallbackCode,
      })
      setSessTitle("")
      if (id) setSelectedSessionId(id)
      onNotice("Live check-in session opened. Click Show QR on Screen to display rotating code.")
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not create session.")
    }
  }

  async function handleIssueCert(e: FormEvent) {
    e.preventDefault()
    const student = cohortTelemetry.find((s) => s.userId === certStudentUid)
    if (!student) {
      onNotice("Select an enrolled student first.")
      return
    }
    const cohort = cohorts.find((c) => c.id === student.cohortId)
    try {
      const certId = await issueCertificate({
        userId: student.userId,
        studentName: student.displayName,
        studentHandle: student.handle,
        programSlug: certProgramSlug,
        programTitle: certProgramTitle.trim(),
        cohortName: cohort?.name ?? "SMK Campus Cohort",
      })
      onNotice(`Certificate ${certId} issued to ${student.displayName}.`)
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not issue certificate.")
    }
  }

  const effectiveCohortId = sessCohortId || cohorts[0]?.id || ""
  const activeSession = batchSessions.find((s) => s.id === selectedSessionId) ?? batchSessions[0]
  const cohortStudentsForSession = activeSession
    ? cohortTelemetry.filter((s) => !activeSession.cohortId || s.cohortId === activeSession.cohortId)
    : cohortTelemetry

  const activeSessionRecords = activeSession
    ? cohortAttendanceRecords.filter((a) => a.sessionId === activeSession.id)
    : []
  const presentCount = activeSessionRecords.filter((a) => a.status === "present").length
  const absentCount = activeSessionRecords.filter((a) => a.status === "absent").length
  const unmarkedCount = Math.max(0, cohortStudentsForSession.length - activeSessionRecords.length)

  const qrPresentCount = qrSession
    ? cohortAttendanceRecords.filter((a) => a.sessionId === qrSession.id && a.status === "present").length
    : 0
  const qrTotalStudents = qrSession
    ? cohortTelemetry.filter((s) => !qrSession.cohortId || s.cohortId === qrSession.cohortId).length
    : 0

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      {qrSession && (
        <AttendanceQrModal
          session={qrSession}
          livePresentCount={qrPresentCount}
          totalStudents={qrTotalStudents}
          onClose={() => setQrSession(null)}
        />
      )}

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <section className="editorial-panel min-w-0 border p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-display text-2xl text-foreground sm:text-3xl">
            <Calendar className="size-5 shrink-0 text-path-accent" aria-hidden="true" />
            Create Check-In Session
          </h2>

          <form onSubmit={(e) => void handleCreateSession(e)} className="mt-4 grid min-w-0 gap-3">
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <select
                value={effectiveCohortId}
                onChange={(e) => setSessCohortId(e.target.value)}
                aria-label="Target cohort for attendance session"
                className="form-control py-2 text-sm"
              >
                {cohorts.length === 0 ? (
                  <option value="">No active cohorts yet</option>
                ) : (
                  cohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.collegeName} — {c.name}
                    </option>
                  ))
                )}
              </select>
              <input
                type="date"
                value={sessDate}
                onChange={(e) => setSessDate(e.target.value)}
                className="form-control py-2 font-mono text-sm"
                required
              />
            </div>

            <input
              value={sessTitle}
              onChange={(e) => setSessTitle(e.target.value)}
              placeholder="Session title (e.g. Week 3 Trees & Recursion)"
              className="form-control min-w-0 py-2 text-sm"
              required
            />

            <Button type="submit" size="sm" className="w-full cursor-pointer justify-self-start sm:w-auto">
              <Plus className="size-3.5" aria-hidden="true" /> Launch Live Check-In Session
            </Button>
          </form>

          <div className="mt-5 border-t border-border/80 pt-4">
            <p className="font-mono text-xs text-muted-foreground">
              Cohort Sessions ({batchSessions.length})
            </p>
            <div className="mt-2 grid max-h-60 gap-2 overflow-y-auto">
              {batchSessions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No sessions created yet.</p>
              ) : (
                batchSessions.map((s) => {
                  const sPresent = cohortAttendanceRecords.filter(
                    (a) => a.sessionId === s.id && a.status === "present",
                  ).length
                  return (
                    <div
                      key={s.id}
                      className={`ws-action-row flex flex-wrap items-center justify-between gap-2 border px-3 py-2.5 text-sm ${
                        activeSession?.id === s.id
                          ? "border-accent bg-[var(--coral-bg)]"
                          : "border-border/75 bg-background/50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSessionId(s.id)
                          setConfirmCloseId(null)
                        }}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <p className="truncate font-semibold text-foreground">{s.title}</p>
                        <p className="font-mono text-xs text-muted-foreground tabular-nums">
                          {s.sessionDate} · {sPresent} present
                        </p>
                      </button>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {s.active && (
                          <button
                            type="button"
                            onClick={() => setQrSession(s)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-[3px] border border-[var(--svg-blue)]/50 bg-[var(--svg-blue-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--svg-blue-ink)] hover:border-[var(--svg-blue)] cursor-pointer sm:min-h-8"
                          >
                            <QrCode className="size-3.5" aria-hidden="true" /> QR
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void setBatchSessionActive(s.id, !s.active)}
                          className={`min-h-9 rounded-[3px] border px-2.5 py-1 font-mono text-xs transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] cursor-pointer sm:min-h-8 ${
                            s.active
                              ? "border-emerald-500/40 text-[var(--success-ink)]"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {s.active ? "OPEN" : "CLOSED"}
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </section>

        <section className="editorial-panel min-w-0 border p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate font-display text-2xl text-foreground sm:text-3xl">
                {activeSession ? activeSession.title : "Roster"}
              </h2>
              {activeSession && (
                <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                  <span className="text-[var(--success-ink)]">{presentCount} present</span>
                  {" · "}
                  <span className="text-path-accent">{absentCount} absent</span>
                  {" · "}
                  <span>{unmarkedCount} unmarked</span>
                </p>
              )}
            </div>
            {activeSession?.active && (
              <Button
                type="button"
                variant="accent"
                size="sm"
                onClick={() => setQrSession(activeSession)}
                className="shrink-0 cursor-pointer"
              >
                <QrCode className="size-3.5" aria-hidden="true" /> Show QR on Screen
              </Button>
            )}
          </div>

          {activeSession?.active && cohortStudentsForSession.length > 0 && (
            <div className="ws-status-enter mt-3 flex flex-wrap items-center justify-between gap-2 border border-border/80 bg-secondary/25 px-3 py-2 text-xs">
              {confirmCloseId === activeSession.id ? (
                <>
                  <span className="font-mono text-foreground">
                    Close session &amp; mark {unmarkedCount} unmarked as Absent?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={closingBusy}
                      onClick={async () => {
                        setClosingBusy(true)
                        try {
                          const count = await closeAndMarkRemainingAbsent({
                            session: activeSession,
                            cohortStudents: cohortStudentsForSession,
                          })
                          setConfirmCloseId(null)
                          onNotice(`Session closed. Marked ${count} remaining student(s) absent.`)
                        } finally {
                          setClosingBusy(false)
                        }
                      }}
                      className="min-h-8 rounded-[3px] bg-[var(--coral-fill)] px-2.5 py-1 font-mono font-semibold text-white cursor-pointer"
                    >
                      {closingBusy ? "Closing..." : "Confirm Close"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmCloseId(null)}
                      className="min-h-8 rounded-[3px] border border-border px-2.5 py-1 font-mono text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="font-mono text-muted-foreground">
                    Rotating 20s QR · 1 device/session
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmCloseId(activeSession.id)}
                    className="min-h-8 rounded-[3px] border border-accent/45 px-2.5 py-1 font-mono font-medium text-path-accent hover:bg-[var(--coral-bg)] cursor-pointer"
                  >
                    Close &amp; Mark Absent ({unmarkedCount})
                  </button>
                </>
              )}
            </div>
          )}

          {!activeSession ? (
            <EmptyState
              icon={CheckCircle2}
              title="Pick a session"
              className="mt-3 py-6"
            />
          ) : cohortStudentsForSession.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No students in cohort"
              className="mt-3 py-6"
            />
          ) : (
            <div className="mt-4 grid max-h-80 gap-2 overflow-y-auto">
              {cohortStudentsForSession.map((stu) => {
                const record = activeSessionRecords.find((a) => a.userId === stu.userId)
                return (
                  <div
                    key={stu.userId}
                    className="flex flex-wrap items-center justify-between gap-2 border border-border/75 bg-background/50 px-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-1.5 font-semibold text-foreground">
                        <span className="truncate">{stu.displayName}</span>
                        {record?.source && (
                          <span className="rounded-[2px] border border-border bg-secondary/40 px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase text-muted-foreground">
                            {record.source === "qr_code" ? "QR" : "Mentor"}
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {stu.rollNo || stu.handle} · {stu.btechYear}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void markStudentAttendance({
                            sessionId: activeSession.id,
                            cohortId: activeSession.cohortId,
                            collegeId: activeSession.collegeId,
                            userId: stu.userId,
                            studentName: stu.displayName,
                            status: "present",
                          })
                        }
                        className={`min-h-10 rounded-[3px] border px-2.5 py-1 font-mono text-xs transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.96] cursor-pointer sm:min-h-8 ${
                          record?.status === "present"
                            ? "border-emerald-500 bg-[var(--success-fill)] text-white"
                            : "border-border text-muted-foreground hover:border-emerald-500/60 hover:text-foreground"
                        }`}
                      >
                        Present
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void markStudentAttendance({
                            sessionId: activeSession.id,
                            cohortId: activeSession.cohortId,
                            collegeId: activeSession.collegeId,
                            userId: stu.userId,
                            studentName: stu.displayName,
                            status: "absent",
                          })
                        }
                        className={`min-h-10 rounded-[3px] border px-2.5 py-1 font-mono text-xs transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.96] cursor-pointer sm:min-h-8 ${
                          record?.status === "absent"
                            ? "border-accent bg-[var(--coral-fill)] text-white"
                            : "border-border text-muted-foreground hover:border-accent/60 hover:text-foreground"
                        }`}
                      >
                        Absent
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <section className="editorial-panel min-w-0 border p-4 sm:p-5">
          <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
            <MessageSquare className="size-3.5" aria-hidden="true" />
            Student Doubt Queue ({topicDoubts.length})
          </div>
          <h2 className="mt-1 font-display text-2xl text-foreground sm:text-3xl">Answer Lesson Questions</h2>

          <div className="mt-4 grid max-h-96 gap-3 overflow-y-auto">
            {topicDoubts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No student doubts posted yet.</p>
            ) : (
              topicDoubts.map((doubt) => (
                <div key={doubt.id} className="min-w-0 border border-border/80 bg-background/50 p-3.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="min-w-0 break-words font-semibold text-foreground">
                      {doubt.studentName} · {doubt.contextLabel}
                    </span>
                    <span
                      className={`shrink-0 ${doubt.status === "answered" ? "text-[var(--success-ink)]" : "text-path-accent"}`}
                    >
                      {doubt.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1.5 break-words text-foreground/95">{doubt.question}</p>
                  {doubt.mentorReply ? (
                    <p className="mt-2 break-words border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-foreground">
                      Reply: {doubt.mentorReply}
                    </p>
                  ) : (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <input
                        value={replyDrafts[doubt.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [doubt.id]: e.target.value }))
                        }
                        placeholder="Write concise explanation..."
                        className="form-control min-h-10 min-w-0 flex-1 py-1.5 text-sm"
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="cursor-pointer"
                        onClick={async () => {
                          const text = replyDrafts[doubt.id]?.trim()
                          if (!text) return
                          await replyTopicDoubt(doubt.id, text)
                          onNotice("Doubt reply published.")
                        }}
                      >
                        Reply
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        <section className="editorial-panel min-w-0 border p-4 sm:p-5">
          <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
            <Award className="size-3.5" aria-hidden="true" />
            Verified Track Credentials
          </div>
          <h2 className="mt-1 font-display text-2xl text-foreground sm:text-3xl">Issue Completion Certificate</h2>

          <form onSubmit={(e) => void handleIssueCert(e)} className="mt-4 grid min-w-0 gap-3">
            <select
              value={certStudentUid}
              onChange={(e) => setCertStudentUid(e.target.value)}
              className="form-control py-2 text-sm"
              required
            >
              <option value="">Select Enrolled Student...</option>
              {cohortTelemetry.map((stu) => (
                <option key={stu.userId} value={stu.userId}>
                  {stu.displayName} ({stu.rollNo || stu.handle}) — {stu.oaBestRatio}% OA
                </option>
              ))}
            </select>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={certProgramSlug}
                onChange={(e) => setCertProgramSlug(e.target.value as ProgramSlug)}
                className="form-control py-2 text-sm"
              >
                <option value="dsa">DSA &amp; Competitive Track</option>
                <option value="python">Python Foundations Track</option>
                <option value="web-development">Full-Stack Web Capstone</option>
                <option value="machine-learning">AI &amp; ML Pipeline Track</option>
              </select>
              <input
                value={certProgramTitle}
                onChange={(e) => setCertProgramTitle(e.target.value)}
                placeholder="Certificate Title"
                className="form-control py-2 text-sm"
                required
              />
            </div>

            <Button type="submit" size="sm" className="cursor-pointer justify-self-start">
              <CheckCircle2 className="size-3.5" aria-hidden="true" /> Issue Signed Certificate
            </Button>
          </form>

          <div className="mt-5 border-t border-border/80 pt-4">
            <p className="font-mono text-xs text-muted-foreground">
              Issued Certificates ({certificates.length})
            </p>
            <div className="mt-2 grid max-h-48 gap-2 overflow-y-auto">
              {certificates.length === 0 ? (
                <p className="text-sm text-muted-foreground">No certificates issued yet.</p>
              ) : (
                certificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="flex items-center justify-between border border-border/75 bg-background/50 px-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-foreground">{cert.studentName}</p>
                      <p className="break-all font-mono text-xs text-[var(--success-ink)]">
                        {cert.id} · {cert.programTitle}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
