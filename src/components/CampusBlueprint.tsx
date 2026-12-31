import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react"
import { createPortal } from "react-dom"
import { ArrowUpRight, BarChart3, Calendar, Check, FileText, Layers, Printer, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useFocusTrap } from "@/hooks/useMotion"
import {
  buildSyllabusBrief,
  computeTierPercentages,
  SAMPLE_COHORT_DATA,
  type DeliveryMode,
} from "@/lib/tpoAnalytics"

type BatchKey = "second-year" | "third-year" | "final-year"
type CampusTabKey = BatchKey | "tpo-report"

const BATCH_BLUEPRINTS: Record<
  BatchKey,
  {
    tabLabel: string
    yearBadge: string
    title: string
    schedule: string
    tracks: string
    deliverables: string[]
    contactNote: string
  }
> = {
  "second-year": {
    tabLabel: "2nd Year",
    yearBadge: "FOUNDATION COHORT",
    title: "Programming Foundations & Core DSA",
    schedule: "Semester-aligned · 4 hrs / week or 3-week campus bridge",
    tracks: "Python Programming + Stage 1–3 DSA",
    deliverables: [
      "Zero-to-clean coding fluency with memory & recursion tracing",
      "60+ guided logic & pattern-building problems solved live",
      "Weekly mini-evaluations mapped to university lab schedules",
    ],
    contactNote:
      "Interested in a 2nd Year Foundation cohort (Python + Core DSA). Batch size: ",
  },
  "third-year": {
    tabLabel: "3rd Year",
    yearBadge: "PLACEMENT TRACK",
    title: "Interview DSA + Full-Stack Build Lab",
    schedule: "6–8 Week Track · Offline lab or hybrid",
    tracks: "Complete DSA + Full-Stack Web or AI/ML",
    deliverables: [
      "150+ assessment-grade DSA drills across trees, graphs & DP",
      "Production-deployed React + API or ML portfolio project",
      "Timed online assessment simulations & code-review feedback",
    ],
    contactNote:
      "Interested in a 3rd Year Placement Prep cohort (DSA + Full-Stack/AI). Batch size: ",
  },
  "final-year": {
    tabLabel: "Final Year",
    yearBadge: "CAMPUS SPRINT",
    title: "Day-1 Placement & OA Bootcamp",
    schedule: "2–3 Week Intensive Bootcamp · Pre-placement window",
    tracks: "High-Frequency DSA Patterns + Mock Technical Rounds",
    deliverables: [
      "Targeted company OA pattern sprints (arrays, sliding window, DP)",
      "Live complexity optimization & debugging under timer pressure",
      "1-on-1 resume project walkthrough & technical interview drills",
    ],
    contactNote:
      "Interested in a Final Year Placement Bootcamp sprint. Target drive date & batch size: ",
  },
}

type CampusBlueprintProps = {
  onSelectBatch: (interest: string, note: string, batchYear?: string) => void
  onNavigate?: (href: string) => void
}

const CAMPUS_TABS: CampusTabKey[] = ["second-year", "third-year", "final-year", "tpo-report"]

export default function CampusBlueprint({ onSelectBatch, onNavigate }: CampusBlueprintProps) {
  const [selectedTab, setSelectedTab] = useState<CampusTabKey>("third-year")
  const [showBriefModal, setShowBriefModal] = useState(false)
  const [collegeName, setCollegeName] = useState("")
  const [batchSize, setBatchSize] = useState(120)
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>("Offline Campus Lab")
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const briefDialogRef = useRef<HTMLDivElement>(null)

  useFocusTrap(showBriefModal, briefDialogRef, () => setShowBriefModal(false))

  useEffect(() => {
    if (!showBriefModal) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    document.body.dataset.printModal = "true"
    return () => {
      document.body.style.overflow = prev
      delete document.body.dataset.printModal
    }
  }, [showBriefModal])

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx: number | null = null
    if (event.key === "ArrowRight") {
      nextIdx = (idx + 1) % CAMPUS_TABS.length
    } else if (event.key === "ArrowLeft") {
      nextIdx = (idx - 1 + CAMPUS_TABS.length) % CAMPUS_TABS.length
    } else if (event.key === "Home") {
      nextIdx = 0
    } else if (event.key === "End") {
      nextIdx = CAMPUS_TABS.length - 1
    }
    if (nextIdx === null) return
    event.preventDefault()
    setSelectedTab(CAMPUS_TABS[nextIdx])
    tabRefs.current[nextIdx]?.focus()
  }

  const activeBatchKey: BatchKey = selectedTab === "tpo-report" ? "third-year" : selectedTab
  const active = BATCH_BLUEPRINTS[activeBatchKey]
  const sortedBottlenecks = useMemo(
    () =>
      [...SAMPLE_COHORT_DATA.bottlenecks]
        .sort((a, b) => a.passRatePct - b.passRatePct)
        .slice(0, 3),
    [],
  )
  const tierPct = useMemo(
    () => computeTierPercentages(SAMPLE_COHORT_DATA.tierDistribution),
    [],
  )
  const syllabusBrief = useMemo(
    () =>
      buildSyllabusBrief({
        collegeName,
        batchKey: activeBatchKey,
        batchSize,
        deliveryMode,
      }),
    [collegeName, activeBatchKey, batchSize, deliveryMode],
  )

  return (
    <section
      id="campus"
      className="border-t border-border/80 bg-background px-4 py-14 sm:px-10 sm:py-20"
    >
      <div className="mx-auto max-w-7xl min-w-0">
        {/* Compact Section Header */}
        <div className="mb-10 flex flex-col gap-4 border-b border-border/80 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="font-display text-4xl leading-[0.96] tracking-[-0.02em] sm:text-5xl lg:text-[3.5rem]">
            Partner with SMK to{" "}
            <em className="hero-em not-italic">train your students.</em>
          </h2>
          <span className="shrink-0 font-mono text-xs text-muted-foreground sm:text-[13px]">
            NAAC/NBA audit-ready exports
          </span>
        </div>

        {/* Aligned 2-Column Interactive Grid */}
        <div className="grid min-w-0 gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-stretch lg:gap-10">
          {/* Left Column: Flush Architectural Ledger (quiets noise so right workbench dominates) */}
          <ol className="flex h-full min-w-0 flex-col divide-y divide-border/80 border-y border-border/80">
            <li className="flex flex-1 items-center gap-6 py-6 sm:py-8">
              <span className="font-display text-5xl leading-none text-path-accent tabular-nums sm:text-6xl">
                01
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-3xl font-normal leading-tight text-foreground sm:text-[2.1rem]">
                  Batch-matched tracks
                </h3>
                <p className="mt-1 font-mono text-xs text-muted-foreground sm:text-[13px]">
                  2nd · 3rd · Final Year
                </p>
              </div>
            </li>
            <li className="flex flex-1 items-center gap-6 py-6 sm:py-8">
              <span className="font-display text-5xl leading-none text-path-accent tabular-nums sm:text-6xl">
                02
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-3xl font-normal leading-tight text-foreground sm:text-[2.1rem]">
                  Live TPO analytics
                </h3>
                <p className="mt-1 font-mono text-xs text-muted-foreground sm:text-[13px]">
                  Heatmaps · NAAC/NBA CSV &amp; PDF
                </p>
              </div>
            </li>
            <li className="flex flex-1 items-center gap-6 py-6 sm:py-8">
              <span className="font-display text-5xl leading-none text-path-accent tabular-nums sm:text-6xl">
                03
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-3xl font-normal leading-tight text-foreground sm:text-[2.1rem]">
                  Offline or hybrid
                </h3>
                <p className="mt-1 font-mono text-xs text-muted-foreground sm:text-[13px]">
                  On-campus labs · Live grading
                </p>
              </div>
            </li>
          </ol>

          {/* Right Column: Interactive Batch Blueprint + TPO Sample Report Panel (zero internal scroll) */}
          <div className="editorial-panel flex min-w-0 flex-col justify-between border lg:min-h-[520px]">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/80 px-4 py-3 sm:px-6 xl:flex-nowrap">
              <div className="flex shrink-0 items-center gap-2">
                <span className="size-2 bg-accent" aria-hidden="true" />
                <p className="font-mono text-[13px] font-semibold text-foreground whitespace-nowrap">
                  Campus &amp; TPO Preview
                </p>
              </div>
              <div
                className="flex w-full max-w-full overflow-x-auto rounded-[4px] border border-border p-0.5 xl:w-auto xl:shrink-0"
                role="tablist"
                aria-label="Select college batch year or TPO preview"
              >
                {(Object.keys(BATCH_BLUEPRINTS) as BatchKey[]).map((key, idx) => {
                  const isCurrent = selectedTab === key
                  return (
                    <button
                      key={key}
                      ref={(el) => {
                        tabRefs.current[idx] = el
                      }}
                      id={`campus-tab-${key}`}
                      type="button"
                      role="tab"
                      tabIndex={isCurrent ? 0 : -1}
                      aria-selected={isCurrent}
                      aria-controls={`campus-panel-${key}`}
                      onClick={() => setSelectedTab(key)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`min-h-10 flex-1 rounded-[3px] px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer sm:min-h-8 sm:flex-none sm:px-2.5 sm:text-[13px] ${
                        isCurrent
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {BATCH_BLUEPRINTS[key].tabLabel}
                    </button>
                  )
                })}
                <button
                  ref={(el) => {
                    tabRefs.current[3] = el
                  }}
                  id="campus-tab-tpo-report"
                  type="button"
                  role="tab"
                  tabIndex={selectedTab === "tpo-report" ? 0 : -1}
                  aria-selected={selectedTab === "tpo-report"}
                  aria-controls="campus-panel-tpo-report"
                  onClick={() => setSelectedTab("tpo-report")}
                  onKeyDown={(e) => handleTabKeyDown(e, 3)}
                  className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-[3px] px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer sm:min-h-8 sm:flex-none sm:gap-1.5 sm:px-2.5 sm:text-[13px] ${
                    selectedTab === "tpo-report"
                      ? "bg-[var(--coral-fill)] text-white"
                      : "text-path-accent hover:text-foreground"
                  }`}
                >
                  <BarChart3 className="size-3 shrink-0" aria-hidden="true" />
                  <span>TPO<span className="hidden sm:inline"> Report</span></span>
                </button>
              </div>
            </div>

            {selectedTab !== "tpo-report" ? (
              <>
                <div
                  id={`campus-panel-${activeBatchKey}`}
                  key={activeBatchKey}
                  className="ws-view-enter flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-7"
                  role="tabpanel"
                  aria-labelledby={`campus-tab-${activeBatchKey}`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-3xl leading-tight text-foreground">
                        {active.title}
                      </h3>
                      <span className="border border-border bg-secondary/45 px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                        {active.yearBadge}
                      </span>
                    </div>

                    <dl className="mt-5 grid gap-4 border-y border-border/80 py-4 sm:grid-cols-2">
                      <div>
                        <dt className="flex items-center gap-1.5 font-mono text-[13px] text-muted-foreground">
                          <Calendar className="size-3.5 text-path-accent" aria-hidden="true" />
                          Cadence
                        </dt>
                        <dd className="mt-1 text-sm font-medium leading-relaxed text-foreground sm:text-sm">
                          {active.schedule}
                        </dd>
                      </div>
                      <div>
                        <dt className="flex items-center gap-1.5 font-mono text-[13px] text-muted-foreground">
                          <Layers className="size-3.5 text-path-accent" aria-hidden="true" />
                          Track Mix
                        </dt>
                        <dd className="mt-1 text-sm font-medium leading-relaxed text-foreground sm:text-sm">
                          {active.tracks}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <ul className="grid gap-3 pt-4">
                    {active.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground/90 sm:text-sm">
                        <Check className="mt-0.5 size-4 shrink-0 text-path-accent" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col gap-2.5 border-t border-border/80 bg-background/35 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-6">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowBriefModal(true)}
                    className="w-full sm:w-auto"
                  >
                    <FileText className="size-3.5" aria-hidden="true" />
                    Generate Custom Syllabus Brief
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={() =>
                      onSelectBatch(
                        "Campus training / college collaboration",
                        active.contactNote,
                        active.tabLabel,
                      )
                    }
                    className="w-full px-4 sm:w-auto"
                  >
                    Discuss {active.tabLabel} batch <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div
                  id="campus-panel-tpo-report"
                  key="tpo-report"
                  className="ws-view-enter flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-6"
                  role="tabpanel"
                  aria-labelledby="campus-tab-tpo-report"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-2.5 xl:flex-nowrap">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h3 className="font-display text-[25px] leading-tight text-foreground sm:text-[1.7rem]">
                          TPO Placement Readiness Matrix
                        </h3>
                        <span className="shrink-0 border border-dashed border-border bg-secondary/45 px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                          DEMO DATA · 120 students
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[13px] font-semibold text-[var(--success-ink)] tabular-nums">
                        {SAMPLE_COHORT_DATA.avgAttendancePct}% Avg Attendance
                      </span>
                    </div>

                    {/* Tier Distribution Bar */}
                    <div className="mt-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="font-medium text-foreground">Cohort Readiness Distribution</span>
                        <span className="font-mono text-[13px] text-muted-foreground tabular-nums">
                          Foundation {tierPct.foundationPct}% · Core {tierPct.assessmentReadyPct}% · Product {tierPct.productReadyPct}%
                        </span>
                      </div>
                      <div className="ws-seg-reveal mt-2 flex h-3 w-full overflow-hidden border border-border/80 bg-background">
                        <div
                          style={{ width: `${tierPct.foundationPct}%` }}
                          className="bg-accent"
                          title={`Foundation: ${SAMPLE_COHORT_DATA.tierDistribution.foundation} students`}
                        />
                        <div
                          style={{ width: `${tierPct.assessmentReadyPct}%` }}
                          className="bg-[var(--svg-blue)]"
                          title={`Assessment-Ready: ${SAMPLE_COHORT_DATA.tierDistribution.assessmentReady} students`}
                        />
                        <div
                          style={{ width: `${tierPct.productReadyPct}%` }}
                          className="bg-emerald-500"
                          title={`Product-Ready: ${SAMPLE_COHORT_DATA.tierDistribution.productReady} students`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Topic Bottleneck Heatmap + OA Trend (equal-height side-by-side columns) */}
                  <div className="mt-4 grid flex-1 items-stretch gap-4 sm:grid-cols-[0.9fr_1.1fr]">
                    <div className="flex flex-col">
                      <p className="font-mono text-[13px] font-semibold text-muted-foreground">
                        Lowest Mastery Bottlenecks
                      </p>
                      <div className="mt-2 grid flex-1 grid-rows-3 gap-2">
                        {sortedBottlenecks.map((b, idx) => (
                          <div key={b.topic} className="flex flex-col justify-center border border-border/70 bg-background/50 px-3 py-2">
                            <div className="flex items-center justify-between gap-2 text-sm">
                              <span className="truncate font-medium text-foreground">{b.topic}</span>
                              <span
                                className={`font-mono text-[13px] font-semibold tabular-nums ${
                                  b.passRatePct < 50 ? "text-path-accent" : "text-[var(--svg-blue-ink)]"
                                }`}
                              >
                                {b.passRatePct}%
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-border/50">
                              <div
                                className={b.passRatePct < 50 ? "ws-meter-x h-full bg-accent" : "ws-meter-x h-full bg-[var(--svg-blue)]"}
                                style={{
                                  transform: `scaleX(${b.passRatePct / 100})`,
                                  "--ws-delay": `${idx * 45}ms`,
                                } as CSSProperties}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-col">
                      <p className="font-mono text-[13px] font-semibold text-muted-foreground">
                        6-Week OA Pass-Rate Trend
                      </p>
                      <div className="mt-2 min-w-0 overflow-x-auto border border-border/70 bg-background/50 px-3 pb-3 pt-5 flex-1 flex flex-col justify-end">
                        <div className="flex min-h-[120px] min-w-[260px] flex-1 items-end gap-2">
                          {SAMPLE_COHORT_DATA.oaTrend.map((pt, idx) => (
                            <div key={pt.week} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                              <span className="font-mono text-[11px] text-foreground tabular-nums sm:text-xs">
                                {pt.passRatePct}%
                              </span>
                              <div className="flex w-full flex-1 items-end overflow-hidden bg-border/30">
                                <div
                                  className="ws-meter-y w-full bg-[var(--svg-blue)]"
                                  style={{
                                    transform: `scaleY(${pt.passRatePct / 100})`,
                                    "--ws-delay": `${Math.min(idx * 35, 210)}ms`,
                                  } as CSSProperties}
                                />
                              </div>
                              <span className="font-mono text-[11px] text-muted-foreground sm:text-xs">{pt.week}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 border-t border-border/80 bg-background/35 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-6">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowBriefModal(true)}
                    className="w-full sm:w-auto"
                  >
                    <FileText className="size-3.5" aria-hidden="true" />
                    Generate Custom Syllabus Brief
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={() => onNavigate?.("/demo/tpo")}
                    className="w-full px-4 sm:w-auto"
                  >
                    Preview TPO Demo Dashboard <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Custom Printable Syllabus Brief Modal (portaled for isolated PDF printing) */}
      {showBriefModal &&
        createPortal(
          <div
            className="ws-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[var(--modal-scrim)] p-0 backdrop-blur-[3px] sm:items-center sm:p-4 print:static print:bg-white print:p-0"
            role="dialog"
            aria-modal="true"
            aria-labelledby="syllabus-brief-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowBriefModal(false)
            }}
          >
          <div
            ref={briefDialogRef}
            className="ws-modal-panel editorial-panel flex max-h-[92svh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[8px] border sm:rounded-none print:max-h-none print:overflow-visible print:border-0 print:shadow-none"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-6 sm:py-4 print:hidden">
              <h3 id="syllabus-brief-title" className="truncate font-display text-2xl text-foreground sm:text-3xl">
                Custom Syllabus Brief
              </h3>
              <button
                type="button"
                onClick={() => setShowBriefModal(false)}
                aria-label="Close syllabus brief generator"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-[4px] border border-border text-foreground hover:border-accent hover:text-path-accent cursor-pointer"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {/* Configurator Controls (Hidden in Print) */}
            <div className="grid shrink-0 gap-3 border-b border-border bg-background/50 px-4 py-3.5 sm:grid-cols-3 sm:px-6 sm:py-4 print:hidden">
              <div className="min-w-0">
                <label htmlFor="brief-college" className="text-[13px] font-medium text-muted-foreground">
                  College Name
                </label>
                <input
                  id="brief-college"
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  placeholder="e.g. JNTU Hyderabad"
                  className="form-control mt-1 py-1.5 text-sm"
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="brief-size" className="text-[13px] font-medium text-muted-foreground">
                  Estimated Batch Size
                </label>
                <input
                  id="brief-size"
                  type="number"
                  min={20}
                  max={1000}
                  value={batchSize}
                  onChange={(e) => setBatchSize(Number(e.target.value) || 60)}
                  className="form-control mt-1 py-1.5 text-sm tabular-nums"
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="brief-mode" className="text-[13px] font-medium text-muted-foreground">
                  Delivery Mode
                </label>
                <select
                  id="brief-mode"
                  value={deliveryMode}
                  onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)}
                  className="form-control mt-1 py-1.5 text-sm"
                >
                  <option value="Offline Campus Lab">Offline Campus Lab</option>
                  <option value="Live Hybrid Cohort">Live Hybrid Cohort</option>
                  <option value="Intensive Bootcamp">Intensive Bootcamp</option>
                </select>
              </div>
            </div>

            {/* Printable Proposal Body */}
            <div className="print-proposal flex-1 overflow-y-auto px-6 py-6 text-foreground print:overflow-visible print:max-h-none">
              <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h4 className="font-display text-3xl text-foreground">
                    {syllabusBrief.collegeName}
                  </h4>
                  <p className="mt-1 text-sm text-muted-foreground">
                    SMK TechVora Proposal · {syllabusBrief.yearLabel} · {syllabusBrief.batchSize} Students · {syllabusBrief.deliveryMode}
                  </p>
                </div>
                <div className="text-left font-mono text-sm text-muted-foreground sm:max-w-[46%] sm:shrink-0 sm:text-right">
                  <p className="font-semibold text-foreground">{syllabusBrief.recommendedDuration}</p>
                  <p>{syllabusBrief.tracksIncluded.join(" + ")}</p>
                </div>
              </div>

              <div className="mt-5">
                <h5 className="font-mono text-[13px] font-semibold text-path-accent">
                  Syllabus Modules (Mapped from SMK Roadmaps)
                </h5>
                <div className="mt-3 grid gap-3">
                  {syllabusBrief.modules.map((mod, idx) => (
                    <div key={`${mod.programName}-${mod.stageTitle}`} className="border border-border/80 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-sm text-foreground">
                          {String(idx + 1).padStart(2, "0")}. {mod.stageTitle}
                        </span>
                        <span className="font-mono text-[13px] text-muted-foreground">
                          {mod.programName} · {mod.duration}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Topics: {mod.topics.join(" · ")}
                      </p>
                      <p className="mt-1 text-sm text-foreground/90">
                        <strong>Exit Outcome:</strong> {mod.outcome}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 border-t border-border pt-4">
                <h5 className="font-mono text-[13px] font-semibold text-path-accent">
                  Assessment &amp; NAAC/NBA Documentation Cadence
                </h5>
                <ul className="mt-2.5 grid gap-2 text-sm text-foreground/90">
                  {syllabusBrief.assessmentCadence.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-path-accent" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background/50 px-6 py-4 print:hidden">
              <Button
                type="button"
                variant="outline"
                onClick={() => window.print()}
              >
                <Printer className="size-3.5" aria-hidden="true" />
                Print / Save as PDF
              </Button>
              <Button
                type="button"
                variant="default"
                onClick={() => {
                  setShowBriefModal(false)
                  onSelectBatch(
                    "Campus training / college collaboration",
                    `Custom Syllabus Brief for ${syllabusBrief.collegeName} (${syllabusBrief.yearLabel}, ~${syllabusBrief.batchSize} students, ${syllabusBrief.deliveryMode}). Tracks: ${syllabusBrief.tracksIncluded.join(" + ")}.`,
                    active.tabLabel,
                  )
                }}
                className="px-5"
              >
                Send Proposal to Enquiry Form <ArrowUpRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </section>
  )
}
