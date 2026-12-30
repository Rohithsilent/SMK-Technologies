import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageSquare,
  Plus,
  Users,
} from "lucide-react"
import { KpiStrip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import {
  DEMO_COHORTS,
  DEMO_COLLEGES,
  DEMO_MENTOR_DOUBTS,
  DEMO_PENDING_CAPSTONES,
  SAMPLE_COHORT_DATA,
} from "@/features/demo/demoFixtures"
import { DemoShell } from "@/features/demo/DemoShell"
import type { PersistedProjectSubmission } from "@/types/lms"

function makeDemoCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let out = ""
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

export function DemoMentorPage() {
  const navigate = useNavigate()
  const [capstones, setCapstones] = useState<PersistedProjectSubmission[]>(DEMO_PENDING_CAPSTONES)
  const [doubts, setDoubts] = useState(() => DEMO_MENTOR_DOUBTS.slice(0, 2))
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState("")
  const [copiedInvite, setCopiedInvite] = useState<string | null>(null)
  const [latestCode, setLatestCode] = useState("SMK74B")

  const openDoubtsCount = useMemo(() => doubts.filter((d) => d.status === "open").length, [doubts])
  const pendingCapstonesCount = useMemo(() => capstones.filter((c) => c.status !== "verified").length, [capstones])
  const worstBottlenecks = useMemo(
    () => [...SAMPLE_COHORT_DATA.bottlenecks].sort((a, b) => a.passRatePct - b.passRatePct).slice(0, 3),
    [],
  )

  function flash(msg: string) {
    setNotice(msg)
    window.setTimeout(() => setNotice(""), 2600)
  }

  async function copyInvite(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedInvite(code)
      window.setTimeout(() => setCopiedInvite(null), 1800)
    } catch {
      flash(`Invite code: ${code}`)
    }
  }

  return (
    <DemoShell
      activePath="/demo/mentor"
      title={
        <>
          Mentor Studio <em className="hero-em not-italic">Preview</em>
        </>
      }
      headerActions={
        <Button type="button" size="sm" onClick={() => navigate("/demo/tpo")} className="cursor-pointer">
          View TPO Analytics <ArrowRight className="size-3.5" aria-hidden="true" />
        </Button>
      }
    >
      {notice && (
        <p
          className="mb-3 border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 font-mono text-xs text-[var(--success-ink)]"
          role="status"
        >
          {notice}
        </p>
      )}

      <div className="grid min-w-0 grid-cols-1 gap-4">
        <KpiStrip
          items={[
            { label: "Colleges", value: DEMO_COLLEGES.length },
            { label: "Cohorts", value: DEMO_COHORTS.length, tone: "blue" },
            {
              label: "Open Doubts",
              value: openDoubtsCount,
              tone: openDoubtsCount > 0 ? "accent" : "emerald",
            },
            {
              label: "Pending Capstones",
              value: pendingCapstonesCount,
              tone: pendingCapstonesCount > 0 ? "blue" : "emerald",
            },
          ]}
        />

        {/* Balanced Single-Screen 2×2 Operations Grid */}
        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
          <section className="editorial-panel min-w-0 border p-4">
            <div className="flex items-center justify-between gap-2 border-b border-border/80 pb-2.5">
              <h2 className="flex items-center gap-2 font-display text-xl text-foreground">
                <MessageSquare className="size-4 text-path-accent" aria-hidden="true" />
                Doubt Queue
              </h2>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {openDoubtsCount} open
              </span>
            </div>

            <div className="mt-3 grid min-w-0 grid-cols-1 gap-2.5">
              {doubts.map((doubt) => (
                <div key={doubt.id} className="min-w-0 border border-border/80 bg-background/50 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="min-w-0 break-words font-semibold text-foreground">
                      {doubt.studentName} · {doubt.contextLabel}
                    </span>
                    <span
                      className={`shrink-0 font-semibold ${
                        doubt.status === "answered" ? "text-[var(--success-ink)]" : "text-path-accent"
                      }`}
                    >
                      {doubt.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1 break-words text-xs leading-relaxed text-foreground/95">{doubt.question}</p>
                  {doubt.mentorReply ? (
                    <p className="mt-1.5 break-words border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-xs text-foreground">
                      {doubt.mentorReply}
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <input
                        id={`demo-reply-${doubt.id}`}
                        name={`reply-${doubt.id}`}
                        aria-label={`Reply to ${doubt.studentName}'s doubt`}
                        value={replyDrafts[doubt.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [doubt.id]: e.target.value }))
                        }
                        placeholder="Write a sample reply..."
                        className="form-control min-h-10 min-w-0 flex-1 py-1.5 text-sm"
                      />
                      <Button
                        type="button"
                        size="xs"
                        className="cursor-pointer"
                        onClick={() => {
                          const text = replyDrafts[doubt.id]?.trim()
                          if (!text) return
                          setDoubts((prev) =>
                            prev.map((d) =>
                              d.id === doubt.id
                                ? { ...d, status: "answered", mentorReply: text, repliedBy: "Demo Mentor" }
                                : d,
                            ),
                          )
                          setReplyDrafts((prev) => ({ ...prev, [doubt.id]: "" }))
                          flash("Sample doubt reply saved locally.")
                        }}
                      >
                        Reply
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="editorial-panel min-w-0 border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-2.5">
              <h2 className="font-display text-xl text-foreground">Project Reviews</h2>
              <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                {pendingCapstonesCount} pending
              </span>
            </div>

            <div className="mt-3 grid min-w-0 grid-cols-1 gap-2.5">
              {capstones.map((proj) => (
                <div key={proj.id} className="min-w-0 border border-border/80 bg-background/50 p-3 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-mono text-xs text-muted-foreground">
                        {proj.studentName} (@{proj.studentHandle})
                      </p>
                      <p className="mt-0.5 break-words font-semibold text-foreground">{proj.title}</p>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-xs font-semibold uppercase ${
                        proj.status === "verified" ? "text-[var(--success-ink)]" : "text-[var(--svg-blue-ink)]"
                      }`}
                    >
                      {proj.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-3 font-mono text-xs text-path-accent">
                      <a href={proj.repoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                        GitHub <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                      <a href={proj.liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                        Live <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      disabled={proj.status === "verified"}
                      className="cursor-pointer"
                      onClick={() => {
                        setCapstones((prev) =>
                          prev.map((p) => (p.id === proj.id ? { ...p, status: "verified" } : p)),
                        )
                        flash(`Verified "${proj.title}" in preview state.`)
                      }}
                    >
                      <CheckCircle2 className="size-3" aria-hidden="true" />{" "}
                      {proj.status === "verified" ? "Verified" : "Verify"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="editorial-panel min-w-0 border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-2.5">
              <h2 className="flex items-center gap-2 font-display text-xl text-foreground">
                <Users className="size-4 shrink-0 text-path-accent" aria-hidden="true" />
                Cohorts &amp; Check-In
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-border bg-secondary/40 px-2 py-0.5 font-mono text-xs font-semibold text-path-accent">
                  {latestCode}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    const nextCode = makeDemoCode()
                    setLatestCode(nextCode)
                    flash(`Generated sample check-in code ${nextCode}.`)
                  }}
                  className="cursor-pointer"
                >
                  <Plus className="size-3" aria-hidden="true" />
                  New Code
                </Button>
              </div>
            </div>

            <div className="mt-3 grid min-w-0 grid-cols-1 gap-2">
              {DEMO_COHORTS.map((coh) => (
                <div
                  key={coh.id}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-2 border border-border/80 bg-background/50 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold text-foreground">{coh.name}</p>
                    <p className="break-words font-mono text-muted-foreground">{coh.collegeName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyInvite(coh.inviteCode)}
                    className="inline-flex min-h-10 items-center gap-1 rounded-[4px] border border-border bg-background px-2.5 py-1 font-mono font-semibold text-foreground hover:border-accent cursor-pointer sm:min-h-8"
                  >
                    {copiedInvite === coh.inviteCode ? (
                      <>
                        <Check className="size-3 text-[var(--success-ink)]" aria-hidden="true" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" aria-hidden="true" /> {coh.inviteCode}
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="editorial-panel min-w-0 border p-4">
            <div className="flex items-center justify-between gap-2 border-b border-border/80 pb-2.5">
              <h2 className="flex items-center gap-2 font-display text-xl text-foreground">
                <BookOpen className="size-4 shrink-0 text-path-accent" aria-hidden="true" />
                Remedial Focus
              </h2>
              <button
                type="button"
                onClick={() => navigate("/demo/student")}
                className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-medium text-path-accent hover:underline cursor-pointer"
              >
                Student Lab <ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 grid min-w-0 grid-cols-1 gap-2">
              {worstBottlenecks.map((item) => (
                <button
                  key={item.topic}
                  type="button"
                  onClick={() => navigate(item.roadmapHref)}
                  className="flex min-w-0 w-full flex-wrap items-center justify-between gap-2 border border-border/80 bg-background/50 px-3 py-2.5 text-left text-xs transition-colors hover:border-accent cursor-pointer"
                >
                  <span className="min-w-0 truncate font-semibold text-foreground">{item.topic}</span>
                  <span
                    className={`shrink-0 font-mono font-semibold tabular-nums ${
                      item.passRatePct < 50 ? "text-path-accent" : "text-[var(--svg-blue-ink)]"
                    }`}
                  >
                    {item.passRatePct}% · {item.studentsStruggling} students
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </DemoShell>
  )
}
