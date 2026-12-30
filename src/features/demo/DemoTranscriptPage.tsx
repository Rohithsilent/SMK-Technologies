import { useNavigate, useParams } from "react-router-dom"
import { Award, CheckCircle2, ShieldCheck } from "lucide-react"
import { DEMO_CERTIFICATES, SAMPLE_COHORT_DATA } from "@/features/demo/demoFixtures"
import { DemoShell } from "@/features/demo/DemoShell"

export function DemoTranscriptPage() {
  const { handle = "arjun-cse26" } = useParams()
  const navigate = useNavigate()
  const cleanHandle = handle.toLowerCase().replace(/[^a-z0-9-]/g, "")
  const student =
    SAMPLE_COHORT_DATA.students.find((s) => s.handle === cleanHandle) ??
    SAMPLE_COHORT_DATA.students[0]
  const matchingCerts = DEMO_CERTIFICATES.filter(
    (c) => c.studentHandle.toLowerCase() === student.handle.toLowerCase(),
  )

  return (
    <DemoShell
      activePath={`/demo/transcript/${student.handle}`}
      title={
        <>
          Sample Skill <em className="hero-em not-italic">Transcript</em>
        </>
      }
    >
      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
        <article className="editorial-panel min-w-0 border p-4 sm:p-8">
          <div className="border-b border-border/80 pb-5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[13px] font-semibold text-[var(--success-ink)]">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Sample Verified Skill Transcript · Illustrative Data
            </p>
            <h2 className="mt-2 font-display text-4xl text-foreground sm:text-5xl">
              {student.name}
            </h2>
            <p className="mt-1 font-mono text-sm text-muted-foreground">
              Handle: @{student.handle} · {student.year} · Target: {student.tier}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="border border-border/80 bg-background/50 p-4">
              <p className="font-mono text-[13px] uppercase text-muted-foreground">Diagnostic</p>
              <p className="mt-1.5 font-display text-4xl text-foreground tabular-nums">
                {student.diagnosticScore}%
              </p>
            </div>
            <div className="border border-border/80 bg-background/50 p-4">
              <p className="font-mono text-[13px] uppercase text-muted-foreground">Verified Topics</p>
              <p className="mt-1.5 font-display text-4xl text-foreground tabular-nums">
                {student.verifiedTopics}
              </p>
            </div>
            <div className="border border-border/80 bg-background/50 p-4">
              <p className="font-mono text-[13px] uppercase text-muted-foreground">Best OA Ratio</p>
              <p className="mt-1.5 font-display text-4xl text-[var(--success-ink)] tabular-nums">
                {student.oaPassRate}%
              </p>
            </div>
            <div className="border border-border/80 bg-background/50 p-4">
              <p className="font-mono text-[13px] uppercase text-muted-foreground">Attendance</p>
              <p className="mt-1.5 font-display text-4xl text-foreground tabular-nums">
                {student.attendancePct}%
              </p>
            </div>
          </div>

          {matchingCerts.length > 0 && (
            <div className="mt-5 border border-emerald-500/35 bg-emerald-500/5 p-5">
              <p className="font-mono text-[13px] font-semibold text-[var(--success-ink)]">
                Sample Issued Certificates
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {matchingCerts.map((cert) => (
                  <div key={cert.id} className="border border-border/80 bg-background/70 p-3 text-sm">
                    <p className="font-mono text-xs text-[var(--success-ink)]">{cert.id}</p>
                    <p className="mt-0.5 font-semibold text-foreground">{cert.programTitle}</p>
                    <p className="font-mono text-xs text-muted-foreground">{cert.cohortName}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

        <aside className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-24 xl:self-start">
          <section className="editorial-panel min-w-0 border p-4 sm:p-5">
            <p className="font-mono text-[13px] font-semibold text-path-accent">
              Sample Cohort Directory
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Switch between illustrative student transcripts in this demo.
            </p>
            <div className="mt-3 grid gap-2">
              {SAMPLE_COHORT_DATA.students.slice(0, 6).map((stu) => {
                const active = stu.handle === student.handle
                return (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() => navigate(`/demo/transcript/${stu.handle}`)}
                    className={`flex items-center justify-between gap-2 border px-3 py-2.5 text-left text-sm cursor-pointer ${
                      active
                        ? "border-accent bg-[var(--coral-bg)]"
                        : "border-border/80 bg-background/45 hover:border-foreground/40"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">{stu.name}</p>
                      <p className="font-mono text-[13px] text-muted-foreground">
                        @{stu.handle} · {stu.branch}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[13px] font-semibold text-[var(--success-ink)]">
                      {stu.oaPassRate}%
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="editorial-panel min-w-0 border p-4 sm:p-5">
            <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
              <Award className="size-4 shrink-0" aria-hidden="true" />
              Verification Standard
            </div>
            <ul className="mt-3 grid gap-2 text-sm text-foreground/90">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[var(--success-ink)]" aria-hidden="true" />
                Every topic requires passing an interactive check (never self-checked).
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[var(--success-ink)]" aria-hidden="true" />
                Zero PII exposed publicly — verified engineering telemetry only.
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </DemoShell>
  )
}
