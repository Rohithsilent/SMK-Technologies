import { useMemo, useState, type CSSProperties } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowUpRight,
  Download,
  Printer,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { SAMPLE_COHORT_DATA } from "@/features/demo/demoFixtures"
import { DemoShell } from "@/features/demo/DemoShell"
import {
  computeTierPercentages,
  generateCohortCsv,
  type ReadinessTier,
} from "@/lib/tpoAnalytics"

const TIER_FILTERS: Array<"All" | ReadinessTier> = [
  "All",
  "Product-Tier",
  "Assessment-Ready",
  "Foundation / At-Risk",
]

export function DemoTpoPage() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState("")
  const [tierFilter, setTierFilter] = useState<"All" | ReadinessTier>("All")
  const [exportNote, setExportNote] = useState("")

  const tierPct = useMemo(
    () => computeTierPercentages(SAMPLE_COHORT_DATA.tierDistribution),
    [],
  )

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return SAMPLE_COHORT_DATA.students.filter((stu) => {
      const matchesTier = tierFilter === "All" || stu.tier === tierFilter
      const matchesSearch =
        !q ||
        stu.name.toLowerCase().includes(q) ||
        stu.rollNo.toLowerCase().includes(q) ||
        stu.branch.toLowerCase().includes(q)
      return matchesTier && matchesSearch
    })
  }, [searchQuery, tierFilter])

  function handleDownloadCsv() {
    const csv = generateCohortCsv(filteredStudents)
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "smk-techvora-sample-naac-cohort-report.csv"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setExportNote(`Exported ${filteredStudents.length} sample student records to CSV.`)
    window.setTimeout(() => setExportNote(""), 3500)
  }

  return (
    <DemoShell
      activePath="/demo/tpo"
      title={
        <>
          TPO Cohort <em className="hero-em not-italic">Command Center Demo</em>
        </>
      }
      headerActions={
        <>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:border-accent hover:text-path-accent cursor-pointer"
          >
            <Download className="size-3.5" aria-hidden="true" />
            Download Sample CSV
          </button>
          <Button type="button" size="sm" onClick={() => window.print()} className="cursor-pointer">
            <Printer className="size-3.5" aria-hidden="true" />
            Print PDF Report
          </Button>
        </>
      }
    >
      {exportNote && (
        <p className="ws-status-enter mb-4 font-mono text-sm font-medium text-[var(--success-ink)]" role="status">
          {exportNote}
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="ws-stagger-item editorial-kpi min-w-0 p-4 sm:p-5" style={{ "--ws-delay": "0ms" } as CSSProperties}>
          <p className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground sm:text-[13px]">
            <Users className="size-3.5 shrink-0 text-path-accent" aria-hidden="true" />
            <span>Sample Cohort Size</span>
          </p>
          <p className="mt-2 font-display text-4xl leading-none text-foreground tabular-nums sm:text-[2.85rem]">
            {SAMPLE_COHORT_DATA.totalStudents}
          </p>
          <p className="mt-2 text-xs text-muted-foreground sm:text-sm">3rd Year B.Tech · CSE / IT / AI&amp;DS / ECE</p>
        </div>

        <div data-tone="emerald" className="ws-stagger-item editorial-kpi min-w-0 p-4 sm:p-5" style={{ "--ws-delay": "45ms" } as CSSProperties}>
          <p className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground sm:text-[13px]">
            <TrendingUp className="size-3.5 shrink-0 text-[var(--success-ink)]" aria-hidden="true" />
            <span>Product-Tier Ready</span>
          </p>
          <p className="mt-2 font-display text-4xl leading-none text-foreground tabular-nums sm:text-[2.85rem]">
            {SAMPLE_COHORT_DATA.tierDistribution.productReady}
            <span className="ml-1.5 font-mono text-xs text-[var(--success-ink)] sm:text-sm">
              ({tierPct.productReadyPct}%)
            </span>
          </p>
          <p className="mt-2 text-xs text-muted-foreground sm:text-sm">≥ 80% OA &amp; Diagnostic benchmark</p>
        </div>

        <div data-tone="blue" className="ws-stagger-item editorial-kpi min-w-0 p-4 sm:p-5" style={{ "--ws-delay": "90ms" } as CSSProperties}>
          <p className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground sm:text-[13px]">
            <ShieldCheck className="size-3.5 shrink-0 text-[var(--svg-blue-ink)]" aria-hidden="true" />
            <span>Avg Timed OA Pass Rate</span>
          </p>
          <p className="mt-2 font-display text-4xl leading-none text-foreground tabular-nums sm:text-[2.85rem]">
            {SAMPLE_COHORT_DATA.avgOaPassRate}%
          </p>
          <p className="mt-2 text-xs text-muted-foreground sm:text-sm">+35% improvement over 6 weeks</p>
        </div>

        <div data-tone="accent" className="ws-stagger-item editorial-kpi min-w-0 p-4 sm:p-5" style={{ "--ws-delay": "135ms" } as CSSProperties}>
          <p className="font-mono text-xs text-muted-foreground sm:text-[13px]">
            Lab Attendance &amp; Drills
          </p>
          <p className="mt-2 font-display text-4xl leading-none text-foreground tabular-nums sm:text-[2.85rem]">
            {SAMPLE_COHORT_DATA.avgAttendancePct}%
          </p>
          <p className="mt-2 text-xs text-muted-foreground sm:text-sm">NAAC/NBA auditable log ready</p>
        </div>
      </section>

      <section className="mt-5 grid min-w-0 gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="editorial-panel min-w-0 border p-4 sm:p-6">
          <h2 className="font-display text-2xl text-foreground sm:text-3xl">
            Where This Sample Batch Needs Remedial Labs
          </h2>
          <div className="mt-5 grid gap-3">
            {SAMPLE_COHORT_DATA.bottlenecks.map((item, idx) => (
              <a
                key={item.topic}
                href={item.roadmapHref}
                onClick={(e) => {
                  e.preventDefault()
                  navigate(item.roadmapHref)
                }}
                className="ws-action-row group block border border-border/80 bg-background/50 p-3.5 hover:border-accent"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <span className="font-semibold text-foreground group-hover:text-path-accent">
                      {item.topic}
                    </span>
                    <span className="ml-2 font-mono text-[13px] text-muted-foreground">
                      {item.track}
                    </span>
                  </div>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      item.passRatePct < 50 ? "text-path-accent" : "text-[var(--svg-blue-ink)]"
                    }`}
                  >
                    {item.passRatePct}% pass · {item.studentsStruggling} struggling
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden bg-border/45">
                  <div
                    className={
                      item.passRatePct < 50 ? "ws-meter-x h-full bg-accent" : "ws-meter-x h-full bg-[var(--svg-blue)]"
                    }
                    style={{
                      transform: `scaleX(${item.passRatePct / 100})`,
                      "--ws-delay": `${Math.min(idx * 40, 200)}ms`,
                    } as CSSProperties}
                  />
                </div>
              </a>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <div className="editorial-panel min-w-0 border p-4 sm:p-6">
            <h2 className="font-display text-2xl text-foreground sm:text-3xl">Placement Readiness Tiers</h2>
            <div className="ws-seg-reveal mt-5 flex h-5 w-full overflow-hidden border border-border/80 bg-background">
              <div style={{ width: `${tierPct.foundationPct}%` }} className="bg-accent" />
              <div style={{ width: `${tierPct.assessmentReadyPct}%` }} className="bg-[var(--svg-blue)]" />
              <div style={{ width: `${tierPct.productReadyPct}%` }} className="bg-emerald-500" />
            </div>
            <dl className="mt-4 grid grid-cols-1 gap-2.5 font-mono text-sm tabular-nums sm:grid-cols-3 sm:gap-3">
              <div className="min-w-0 border border-border/70 bg-background/40 p-3">
                <dt className="text-xs uppercase text-path-accent">Foundation</dt>
                <dd className="mt-1 text-lg font-semibold text-foreground">
                  {SAMPLE_COHORT_DATA.tierDistribution.foundation} ({tierPct.foundationPct}%)
                </dd>
              </div>
              <div className="min-w-0 border border-border/70 bg-background/40 p-3">
                <dt className="text-xs uppercase text-[var(--svg-blue-ink)]">Core Ready</dt>
                <dd className="mt-1 text-lg font-semibold text-foreground">
                  {SAMPLE_COHORT_DATA.tierDistribution.assessmentReady} ({tierPct.assessmentReadyPct}%)
                </dd>
              </div>
              <div className="min-w-0 border border-border/70 bg-background/40 p-3">
                <dt className="text-xs uppercase text-[var(--success-ink)]">Product-Tier</dt>
                <dd className="mt-1 text-lg font-semibold text-foreground">
                  {SAMPLE_COHORT_DATA.tierDistribution.productReady} ({tierPct.productReadyPct}%)
                </dd>
              </div>
            </dl>
          </div>

          <div className="editorial-panel min-w-0 flex-1 border p-4 sm:p-6">
            <h2 className="font-display text-2xl text-foreground sm:text-3xl">
              6-Week Timed OA Pass Rate
            </h2>
            <div className="mt-5 min-w-0 overflow-x-auto border border-border/70 bg-background/50 px-3 pb-3 pt-6 sm:px-4">
              <div className="flex min-h-[152px] min-w-[300px] items-end gap-2.5 sm:gap-3">
                {SAMPLE_COHORT_DATA.oaTrend.map((pt, idx) => (
                  <div key={pt.week} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-foreground tabular-nums sm:text-[13px]">
                      {pt.passRatePct}%
                    </span>
                    <div className="flex h-28 w-full items-end overflow-hidden bg-border/30">
                      <div
                        className="ws-meter-y w-full bg-[var(--svg-blue)]"
                        style={{
                          transform: `scaleY(${pt.passRatePct / 100})`,
                          "--ws-delay": `${Math.min(idx * 35, 210)}ms`,
                        } as CSSProperties}
                      />
                    </div>
                    <span className="whitespace-nowrap font-mono text-xs text-muted-foreground sm:text-[13px]">{pt.week}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="editorial-panel mt-5 min-w-0 border p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-5">
          <h2 className="min-w-0 font-display text-2xl text-foreground sm:text-3xl">
            OA Scoreboard &amp; Attendance Roster
          </h2>
          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto print:hidden">
            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="demo-tpo-roster-search"
                name="rosterSearch"
                type="search"
                aria-label="Search demo student roster"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roll no, name, branch..."
                className="form-control min-h-10 min-w-0 py-1.5 pl-9 pr-3 text-sm"
              />
            </div>
            <div className="inline-flex w-full flex-wrap rounded-[4px] border border-border p-0.5 sm:w-auto">
              {TIER_FILTERS.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTierFilter(tf)}
                  className={`min-h-10 rounded-[3px] px-2.5 py-1 text-[13px] font-medium cursor-pointer sm:min-h-8 ${
                    tierFilter === tf
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Stacked Student Cards (<768px) */}
        <div className="mt-4 grid gap-2.5 md:hidden print:hidden">
          {filteredStudents.map((stu) => (
            <article key={stu.id} className="border border-border/80 bg-background/50 p-3.5 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{stu.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {stu.rollNo} · {stu.branch}
                  </p>
                </div>
                <span
                  className={`shrink-0 border px-2 py-0.5 font-mono text-[11px] font-semibold ${
                    stu.tier === "Product-Tier"
                      ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                      : stu.tier === "Assessment-Ready"
                        ? "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]"
                        : "border-accent/45 bg-[var(--coral-bg)] text-path-accent"
                  }`}
                >
                  {stu.tier}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border/70 pt-2.5 font-mono text-xs tabular-nums">
                <div>
                  <dt className="text-muted-foreground">Diagnostic</dt>
                  <dd className="font-semibold text-foreground">{stu.diagnosticScore}%</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">OA Pass</dt>
                  <dd className="font-semibold text-[var(--success-ink)]">{stu.oaPassRate}%</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Topics</dt>
                  <dd className="font-semibold text-foreground">{stu.verifiedTopics}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Attendance</dt>
                  <dd className="font-semibold text-foreground">{stu.attendancePct}%</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => navigate(`/demo/transcript/${stu.handle}`)}
                className="mt-3 inline-flex min-h-10 w-full items-center justify-center rounded-[4px] border border-border px-3 font-mono text-xs font-medium text-foreground hover:border-accent hover:text-path-accent cursor-pointer"
              >
                View Sample Transcript →
              </button>
            </article>
          ))}
        </div>

        <div className="mt-4 hidden overflow-x-auto md:block print:block print:overflow-visible">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border font-mono text-[13px] text-muted-foreground">
                <th className="py-3 pr-4">Roll No</th>
                <th className="py-3 pr-4">Student</th>
                <th className="py-3 pr-4">Branch</th>
                <th className="py-3 pr-4">Tier</th>
                <th className="py-3 pr-4 text-right">Diagnostic</th>
                <th className="py-3 pr-4 text-right">Verified Topics</th>
                <th className="py-3 pr-4 text-right">OA Pass</th>
                <th className="py-3 pr-4 text-right">Attendance</th>
                <th className="py-3 pr-4">Capstone</th>
                <th className="py-3 text-right print:hidden">Sample Proof</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 tabular-nums">
              {filteredStudents.map((stu) => (
                <tr key={stu.id} className="hover:bg-foreground/[0.03]">
                  <td className="py-3 pr-4 font-mono text-muted-foreground">{stu.rollNo}</td>
                  <td className="py-3 pr-4 font-medium text-foreground">{stu.name}</td>
                  <td className="py-3 pr-4 font-mono text-muted-foreground">{stu.branch}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`font-mono text-[13px] font-semibold ${
                        stu.tier === "Product-Tier"
                          ? "text-[var(--success-ink)]"
                          : stu.tier === "Assessment-Ready"
                            ? "text-[var(--svg-blue-ink)]"
                            : "text-path-accent"
                      }`}
                    >
                      {stu.tier}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-right font-mono">{stu.diagnosticScore}%</td>
                  <td className="py-3 pr-4 text-right font-mono">{stu.verifiedTopics}</td>
                  <td className="py-3 pr-4 text-right font-mono font-semibold">{stu.oaPassRate}%</td>
                  <td className="py-3 pr-4 text-right font-mono">{stu.attendancePct}%</td>
                  <td className="py-3 pr-4 text-muted-foreground">{stu.capstoneStatus}</td>
                  <td className="py-3 text-right print:hidden">
                    <button
                      type="button"
                      onClick={() => navigate(`/demo/transcript/${stu.handle}`)}
                      className="inline-flex items-center gap-1 font-mono text-[13px] font-medium text-path-accent hover:underline cursor-pointer"
                    >
                      View <ArrowUpRight className="size-3" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </DemoShell>
  )
}
