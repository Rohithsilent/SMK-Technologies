import { useState, type FormEvent } from "react"
import { Award, Calendar, CheckCircle2, MessageSquare, Plus } from "lucide-react"
import { EmptyState } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useMentorData } from "@/features/mentor/MentorDataContext"
import type { ProgramSlug } from "@/lib/lmsContent"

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
    sessionCodes,
    cohortTelemetry,
    cohortAttendanceRecords,
    topicDoubts,
    certificates,
    createBatchSession,
    setBatchSessionActive,
    markStudentAttendance,
    replyTopicDoubt,
    issueCertificate,
  } = useMentorData()

  const [sessCohortId, setSessCohortId] = useState("")
  const [sessTitle, setSessTitle] = useState("")
  const [sessDate, setSessDate] = useState(new Date().toISOString().slice(0, 10))
  const [sessCode, setSessCode] = useState(() => generateSessionCode())
  const [selectedSessionId, setSelectedSessionId] = useState("")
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
    const cleanCode = sessCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "")
    if (cleanCode.length < 4 || cleanCode.length > 16) {
      onNotice("Check-in code must be 4–16 letters or digits.")
      return
    }
    try {
      await createBatchSession({
        collegeId: targetCollegeId,
        cohortId: targetCohort.id,
        title: sessTitle.trim(),
        sessionDate: sessDate,
        checkInCode: cleanCode,
      })
      setSessTitle("")
      setSessCode(generateSessionCode())
      onNotice(`Live check-in session opened (Code: ${cleanCode}).`)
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

  return (
    <div className="grid gap-5">
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="editorial-panel border p-5">
          <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
            <Calendar className="size-3.5" aria-hidden="true" />
            Live Cohort Attendance
          </div>
          <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">Create Check-In Session</h2>

          <form onSubmit={(e) => void handleCreateSession(e)} className="mt-4 grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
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

            <div className="grid gap-3 sm:grid-cols-[1.5fr_0.5fr]">
              <input
                value={sessTitle}
                onChange={(e) => setSessTitle(e.target.value)}
                placeholder="Session title (e.g. Week 3 Trees & Recursion)"
                className="form-control py-2 text-sm"
                required
              />
              <input
                value={sessCode}
                onChange={(e) => setSessCode(e.target.value.toUpperCase())}
                placeholder="SMK402"
                className="form-control py-2 font-mono text-sm uppercase"
                required
              />
            </div>

            <Button type="submit" size="sm" className="cursor-pointer justify-self-start">
              <Plus className="size-3.5" aria-hidden="true" /> Launch Live Check-In Session
            </Button>
          </form>

          <div className="mt-5 border-t border-border/80 pt-4">
            <p className="font-mono text-xs text-muted-foreground">
              Cohort Sessions ({batchSessions.length})
            </p>
            <div className="mt-2 grid max-h-52 gap-2 overflow-y-auto">
              {batchSessions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No sessions created yet.</p>
              ) : (
                batchSessions.map((s) => {
                  const secretCode = sessionCodes[s.id] ?? s.checkInCode ?? "Hidden"
                  return (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between gap-2 border px-3 py-2.5 text-sm ${
                        activeSession?.id === s.id
                          ? "border-accent bg-[var(--coral-bg)]"
                          : "border-border/75 bg-background/50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedSessionId(s.id)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <p className="font-semibold text-foreground">{s.title}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {s.sessionDate} · Code: <strong>{secretCode}</strong>
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => void setBatchSessionActive(s.id, !s.active)}
                        className={`rounded-[3px] border px-2 py-1 font-mono text-xs cursor-pointer ${
                          s.active
                            ? "border-emerald-500/40 text-[var(--success-ink)]"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {s.active ? "OPEN" : "CLOSED"}
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </section>

        <section className="editorial-panel border p-5">
          <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
            {activeSession ? activeSession.title : "Roster"}
          </h2>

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
                const record = cohortAttendanceRecords.find(
                  (a) => a.sessionId === activeSession.id && a.userId === stu.userId,
                )
                return (
                  <div
                    key={stu.userId}
                    className="flex flex-wrap items-center justify-between gap-2 border border-border/75 bg-background/50 px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{stu.displayName}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {stu.rollNo || stu.handle} · {stu.btechYear}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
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
                        className={`rounded-[3px] border px-2.5 py-1 font-mono text-xs cursor-pointer ${
                          record?.status === "present"
                            ? "border-emerald-500 bg-[var(--success-fill)] text-white"
                            : "border-border text-muted-foreground"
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
                        className={`rounded-[3px] border px-2.5 py-1 font-mono text-xs cursor-pointer ${
                          record?.status === "absent"
                            ? "border-accent bg-[var(--coral-fill)] text-white"
                            : "border-border text-muted-foreground"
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

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="editorial-panel border p-5">
          <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
            <MessageSquare className="size-3.5" aria-hidden="true" />
            Student Doubt Queue ({topicDoubts.length})
          </div>
          <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">Answer Lesson Questions</h2>

          <div className="mt-4 grid max-h-96 gap-3 overflow-y-auto">
            {topicDoubts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No student doubts posted yet.</p>
            ) : (
              topicDoubts.map((doubt) => (
                <div key={doubt.id} className="border border-border/80 bg-background/50 p-3.5 text-sm">
                  <div className="flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-semibold text-foreground">
                      {doubt.studentName} · {doubt.contextLabel}
                    </span>
                    <span
                      className={doubt.status === "answered" ? "text-[var(--success-ink)]" : "text-path-accent"}
                    >
                      {doubt.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1.5 text-foreground/95">{doubt.question}</p>
                  {doubt.mentorReply ? (
                    <p className="mt-2 border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-foreground">
                      Reply: {doubt.mentorReply}
                    </p>
                  ) : (
                    <div className="mt-2.5 flex gap-2">
                      <input
                        value={replyDrafts[doubt.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [doubt.id]: e.target.value }))
                        }
                        placeholder="Write concise explanation..."
                        className="form-control flex-1 py-1.5 text-sm"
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

        <section className="editorial-panel border p-5">
          <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
            <Award className="size-3.5" aria-hidden="true" />
            Verified Track Credentials
          </div>
          <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">Issue Completion Certificate</h2>

          <form onSubmit={(e) => void handleIssueCert(e)} className="mt-4 grid gap-3">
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
                    <div>
                      <p className="font-semibold text-foreground">{cert.studentName}</p>
                      <p className="font-mono text-xs text-[var(--success-ink)]">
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
