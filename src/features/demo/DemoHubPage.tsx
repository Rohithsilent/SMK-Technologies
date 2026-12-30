import { useMemo } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react"
import { KpiStrip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { programs } from "@/data/roadmaps"
import {
  DEMO_MENTOR_DOUBTS,
  DEMO_PENDING_CAPSTONES,
  DEMO_STUDENT_LC_ASSIGNMENTS,
  SAMPLE_COHORT_DATA,
} from "@/features/demo/demoFixtures"
import { DemoShell } from "@/features/demo/DemoShell"
import { computeTierPercentages } from "@/lib/tpoAnalytics"

export function DemoHubPage() {
  const navigate = useNavigate()

  const tierPct = useMemo(
    () => computeTierPercentages(SAMPLE_COHORT_DATA.tierDistribution),
    [],
  )
  const topBottlenecks = useMemo(
    () =>
      [...SAMPLE_COHORT_DATA.bottlenecks]
        .sort((a, b) => a.passRatePct - b.passRatePct)
        .slice(0, 3),
    [],
  )
  const openDoubtsCount = DEMO_MENTOR_DOUBTS.filter((d) => d.status === "open").length
  const pendingCapstonesCount = DEMO_PENDING_CAPSTONES.filter((c) => c.status === "pending").length
  const latestTrend = SAMPLE_COHORT_DATA.oaTrend[SAMPLE_COHORT_DATA.oaTrend.length - 1]
  const featuredStudents = [
    SAMPLE_COHORT_DATA.students[0],
    SAMPLE_COHORT_DATA.students[1],
    SAMPLE_COHORT_DATA.students[5],
  ]
  const featuredStudent = featuredStudents[0]
  const verifiedLcDemo = DEMO_STUDENT_LC_ASSIGNMENTS.filter((i) => i.initialVerified).length

  const tourCards = [
    {
      title: "Student Portal",
      tag: "Learner",
      href: "/demo/student",
      icon: GraduationCap,
      preview: (
        <div className="grid grid-cols-3 gap-1.5 font-mono text-xs">
          <div className="border border-border/80 bg-background/60 px-2.5 py-2">
            <div className="text-muted-foreground">Avg OA</div>
            <div className="mt-0.5 text-sm font-semibold text-path-accent tabular-nums">
              {SAMPLE_COHORT_DATA.avgOaPassRate}%
            </div>
          </div>
          <div className="border border-border/80 bg-background/60 px-2.5 py-2">
            <div className="text-muted-foreground">LC Done</div>
            <div className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
              {verifiedLcDemo}/{DEMO_STUDENT_LC_ASSIGNMENTS.length}
            </div>
          </div>
          <div className="border border-border/80 bg-background/60 px-2.5 py-2">
            <div className="text-muted-foreground">Attendance</div>
            <div className="mt-0.5 text-sm font-semibold text-[var(--success-ink)] tabular-nums">
              {SAMPLE_COHORT_DATA.avgAttendancePct}%
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "TPO Analytics",
      tag: "Placement Cell",
      href: "/demo/tpo",
      icon: BarChart3,
      preview: (
        <div className="flex h-[58px] items-end gap-1.5 border border-border/80 bg-background/60 px-2.5 py-2">
          {SAMPLE_COHORT_DATA.oaTrend.map((pt, i) => (
            <div key={pt.week} className="flex h-full flex-1 flex-col items-center justify-end">
              <div
                className={i >= 4 ? "w-full bg-emerald-500" : "w-full bg-[var(--svg-blue)]"}
                style={{ height: `${pt.passRatePct}%` }}
              />
            </div>
          ))}
          <div className="ml-1.5 shrink-0 self-center text-right font-mono text-xs leading-tight">
            <div className="text-[11px] text-muted-foreground">Wk 6</div>
            <div className="font-semibold text-[var(--success-ink)] tabular-nums">
              {latestTrend.passRatePct}%
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Mentor Studio",
      tag: "Faculty",
      href: "/demo/mentor",
      icon: Wrench,
      preview: (
        <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
          <div className="flex h-[58px] flex-col justify-center border border-border/80 bg-background/60 px-2.5">
            <span className="text-[11px] text-muted-foreground">Open Doubts</span>
            <span className="mt-0.5 text-sm font-semibold text-path-accent tabular-nums">
              {openDoubtsCount} open
            </span>
          </div>
          <div className="flex h-[58px] flex-col justify-center border border-border/80 bg-background/60 px-2.5">
            <span className="text-[11px] text-muted-foreground">Capstones</span>
            <span className="mt-0.5 text-sm font-semibold text-[var(--svg-blue-ink)] tabular-nums">
              {pendingCapstonesCount} pending
            </span>
          </div>
        </div>
      ),
    },
    {
      title: "Verified Transcript",
      tag: "Recruiter",
      href: `/demo/transcript/${featuredStudent.handle}`,
      icon: Award,
      preview: (
        <div className="flex h-[58px] items-center justify-between gap-2 border border-emerald-500/35 bg-emerald-500/10 px-3 font-mono text-xs">
          <div>
            <div className="font-semibold text-foreground">{featuredStudent.name}</div>
            <div className="text-[11px] text-muted-foreground">
              @{featuredStudent.handle} · OA {featuredStudent.oaPassRate}%
            </div>
          </div>
          <span className="border border-emerald-500/50 bg-background px-2 py-0.5 font-semibold text-[var(--success-ink)]">
            Verified
          </span>
        </div>
      ),
    },
  ]

  return (
    <DemoShell
      activePath="/demo"
      title={
        <>
          Demo <em className="hero-em not-italic">Hub</em>
        </>
      }
      headerActions={
        <Button type="button" size="sm" onClick={() => navigate("/diagnostic")} className="cursor-pointer">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Adaptive Diagnostic
        </Button>
      }
    >
      <div className="grid min-w-0 grid-cols-1 gap-4">
        <KpiStrip
          items={[
            { label: "Sample Cohort", value: `${SAMPLE_COHORT_DATA.totalStudents} students`, icon: Users },
            { label: "Avg OA Pass", value: `${SAMPLE_COHORT_DATA.avgOaPassRate}%`, tone: "blue", icon: TrendingUp },
            { label: "Attendance", value: `${SAMPLE_COHORT_DATA.avgAttendancePct}%`, tone: "emerald", icon: ShieldCheck },
            { label: "Tracks", value: `${programs.length} roadmaps`, tone: "accent", icon: BookOpen },
          ]}
        />

        {/* Compact 2×2 Role Tour Grid */}
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          {tourCards.map((card) => {
            const Icon = card.icon
            return (
              <button
                key={card.href}
                type="button"
                onClick={() => navigate(card.href)}
                className="editorial-panel group flex min-w-0 flex-col justify-between gap-3 border p-4 text-left transition-colors hover:border-accent cursor-pointer"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Icon className="size-4 text-path-accent" aria-hidden="true" />
                    <h2 className="font-display text-2xl leading-tight text-foreground group-hover:text-path-accent">
                      {card.title}
                    </h2>
                  </div>
                  <span className="border border-border bg-secondary/40 px-2 py-0.5 text-xs text-muted-foreground">
                    {card.tag}
                  </span>
                </div>

                {card.preview}

                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground group-hover:text-path-accent">
                  Open preview <ArrowRight className="size-3.5" aria-hidden="true" />
                </span>
              </button>
            )
          })}
        </div>

        {/* Single-Screen Snapshot Strip */}
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <section className="editorial-panel min-w-0 border p-4">
            <div className="flex items-center justify-between gap-2 pb-2.5">
              <h2 className="font-display text-xl text-foreground">Cohort Readiness</h2>
              <button
                type="button"
                onClick={() => navigate("/demo/tpo")}
                className="inline-flex items-center gap-1 font-mono text-xs font-medium text-path-accent hover:underline cursor-pointer"
              >
                TPO Report <ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </div>
            <div className="flex h-2 w-full overflow-hidden border border-border/80 bg-background">
              <div style={{ width: `${tierPct.foundationPct}%` }} className="bg-accent" />
              <div style={{ width: `${tierPct.assessmentReadyPct}%` }} className="bg-[var(--svg-blue)]" />
              <div style={{ width: `${tierPct.productReadyPct}%` }} className="bg-emerald-500" />
            </div>
            <div className="mt-2.5 grid gap-1.5">
              {topBottlenecks.map((item) => (
                <div
                  key={item.topic}
                  className="flex items-center justify-between gap-2 border border-border/70 bg-background/50 px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate font-medium text-foreground">{item.topic}</span>
                  <span
                    className={`shrink-0 font-mono font-semibold tabular-nums ${
                      item.passRatePct < 50 ? "text-path-accent" : "text-[var(--svg-blue-ink)]"
                    }`}
                  >
                    {item.passRatePct}%
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="editorial-panel border p-4">
            <div className="flex items-center justify-between gap-2 pb-2.5">
              <h2 className="font-display text-xl text-foreground">Sample Roster</h2>
              <button
                type="button"
                onClick={() => navigate(`/demo/transcript/${featuredStudent.handle}`)}
                className="inline-flex items-center gap-1 font-mono text-xs font-medium text-path-accent hover:underline cursor-pointer"
              >
                Transcripts <ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </div>
            <div className="grid gap-1.5">
              {featuredStudents.map((stu) => (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => navigate(`/demo/transcript/${stu.handle}`)}
                  className="flex min-h-11 flex-wrap items-center justify-between gap-2 border border-border/70 bg-background/50 px-3 py-2 text-left text-xs transition-colors hover:border-accent cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-foreground">{stu.name}</span>
                    <span className="ml-2 font-mono text-muted-foreground">{stu.rollNo}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                    <span
                      className={
                        stu.tier === "Product-Tier"
                          ? "text-[var(--success-ink)]"
                          : "text-path-accent"
                      }
                    >
                      {stu.tier === "Foundation / At-Risk" ? "Foundation" : stu.tier}
                    </span>
                    <strong className="text-foreground">{stu.oaPassRate}%</strong>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </DemoShell>
  )
}
