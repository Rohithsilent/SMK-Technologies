import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  FilterX,
  Search,
} from "lucide-react"
import { ActivityHeatmap } from "@/components/ActivityHeatmap"
import { EmptyState } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { PROBLEM_TIERS } from "@/data/problems"
import { useStudentData } from "@/features/student/StudentDataContext"
import { computeCodingActivity } from "@/lib/codingActivity"
import { oaRecordToProblem } from "@/lib/lmsContent"
import { OA_PROBLEMS, type OaProblem } from "@/lib/oaEngine"

type DifficultyFilter = "All" | "Easy" | "Medium" | "Hard"
type StatusFilter = "All" | "Solved" | "Attempted" | "Unsolved"

const DIFF_STYLES: Record<OaProblem["difficulty"], string> = {
  Easy: "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]",
  Medium: "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]",
  Hard: "border-accent/45 bg-[var(--coral-bg)] text-path-accent",
}

export function CodingTestsDashboard() {
  const navigate = useNavigate()
  const { oaProblems, oaSubmissions } = useStudentData()

  const problemBank = useMemo(() => {
    const live = oaProblems.map((record) => oaRecordToProblem(record))
    const seen = new Set(live.map((p) => p.id))
    return [...live, ...OA_PROBLEMS.filter((p) => !seen.has(p.id))]
  }, [oaProblems])

  const activity = useMemo(
    () => computeCodingActivity(oaSubmissions, problemBank),
    [oaSubmissions, problemBank],
  )

  const patterns = useMemo(
    () => Array.from(new Set(problemBank.map((p) => p.pattern))).sort((a, b) => a.localeCompare(b)),
    [problemBank],
  )

  const companies = useMemo(
    () =>
      Array.from(
        new Set(
          problemBank.flatMap((p) =>
            p.companyStyle
              .split("/")
              .map((c) => c.trim())
              .filter(Boolean),
          ),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [problemBank],
  )

  const [query, setQuery] = useState("")
  const [tier, setTier] = useState<string>("All")
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("All")
  const [pattern, setPattern] = useState<string>("All")
  const [company, setCompany] = useState<string>("All")
  const [status, setStatus] = useState<StatusFilter>("All")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return problemBank.filter((p) => {
      if (tier !== "All") {
        const normalizedTier = p.tier === "Product Engineering" ? "Product Core" : p.tier
        if (normalizedTier !== tier) return false
      }
      if (difficulty !== "All" && p.difficulty !== difficulty) return false
      if (pattern !== "All" && p.pattern !== pattern) return false
      if (company !== "All") {
        const list = p.companyStyle
          .split("/")
          .map((c) => c.trim().toLowerCase())
        if (!list.includes(company.toLowerCase())) return false
      }
      if (status !== "All") {
        const isSolved = activity.solvedProblemIds.has(p.id)
        const isAttempted = activity.attemptedProblemIds.has(p.id)
        if (status === "Solved" && !isSolved) return false
        if (status === "Attempted" && (isSolved || !isAttempted)) return false
        if (status === "Unsolved" && (isSolved || isAttempted)) return false
      }
      if (q) {
        const haystack = `${p.title} ${p.pattern} ${p.companyStyle} ${p.tier} ${p.id}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [problemBank, tier, difficulty, pattern, company, status, query, activity])

  const hasFilters =
    query.trim() !== "" ||
    tier !== "All" ||
    difficulty !== "All" ||
    pattern !== "All" ||
    company !== "All" ||
    status !== "All"

  function resetFilters() {
    setQuery("")
    setTier("All")
    setDifficulty("All")
    setPattern("All")
    setCompany("All")
    setStatus("All")
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <ActivityHeatmap
        dailyActivity={activity.dailyActivity}
        totalSubmissions={activity.totalSubmissions}
        activeDays={activity.activeDays}
        currentStreak={activity.currentStreak}
        longestStreak={activity.longestStreak}
        solvedByDifficulty={activity.solvedByDifficulty}
        totalByDifficulty={activity.totalByDifficulty}
      />

      {/* Filter Toolbar */}
      <section className="editorial-panel grid min-w-0 grid-cols-1 gap-3 border p-4" aria-label="Filter problems">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div
            className="inline-flex flex-wrap rounded-[4px] border border-border p-0.5"
            role="group"
            aria-label="Filter by tier"
          >
            {(["All", ...PROBLEM_TIERS] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTier(t)}
                className={`min-h-10 rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer sm:min-h-8 ${
                  tier === t
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div
            className="inline-flex flex-wrap rounded-[4px] border border-border p-0.5"
            role="group"
            aria-label="Filter by difficulty"
          >
            {(["All", "Easy", "Medium", "Hard"] as DifficultyFilter[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`min-h-10 rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer sm:min-h-8 ${
                  difficulty === d
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,0.8fr))_auto]">
          <div className="relative min-w-0 sm:col-span-2 xl:col-span-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search coding problems"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, pattern, company..."
              className="form-control min-h-10 py-2 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            aria-label="Filter by pattern"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            className="form-control py-2 text-sm"
          >
            <option value="All">All Patterns</option>
            {patterns.map((pat) => (
              <option key={pat} value={pat}>
                {pat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="form-control py-2 text-sm"
          >
            <option value="All">All Companies</option>
            {companies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className="form-control py-2 text-sm"
          >
            <option value="All">All Status</option>
            <option value="Solved">Solved</option>
            <option value="Attempted">Attempted</option>
            <option value="Unsolved">Unsolved</option>
          </select>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <span className="font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap">
              {filtered.length}/{problemBank.length}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-[4px] border border-border px-2.5 py-2 text-xs font-medium text-muted-foreground hover:border-accent hover:text-foreground cursor-pointer"
              >
                <FilterX className="size-3.5" aria-hidden="true" /> Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Problem Bank Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching problems"
          action={
            <Button type="button" size="sm" onClick={resetFilters} className="cursor-pointer">
              Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Mobile Problem Cards (<768px) */}
          <div className="grid gap-2.5 md:hidden" aria-label="Coding problems list">
            {filtered.map((prob, idx) => {
              const isSolved = activity.solvedProblemIds.has(prob.id)
              const isAttempted = activity.attemptedProblemIds.has(prob.id)
              const firstCompany = prob.companyStyle.split("/")[0]?.trim()
              const rowNum = prob.order ?? idx + 1
              return (
                <article
                  key={prob.id}
                  onClick={() => navigate(`/portal/assessments/${prob.id}`)}
                  className="editorial-panel flex flex-col gap-2.5 border p-3.5 text-sm transition-colors hover:border-accent cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {isSolved ? (
                        <CheckCircle2 className="size-4 shrink-0 text-[var(--success-ink)]" aria-label="Solved" />
                      ) : isAttempted ? (
                        <Clock className="size-4 shrink-0 text-[var(--svg-blue-ink)]" aria-label="Attempted" />
                      ) : (
                        <Circle className="size-4 shrink-0 text-muted-foreground/40" aria-label="Unsolved" />
                      )}
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">#{rowNum}</span>
                      <span className="truncate font-semibold text-foreground">{prob.title}</span>
                    </div>
                    <span className={`shrink-0 border px-2 py-0.5 font-mono text-[11px] font-semibold ${DIFF_STYLES[prob.difficulty]}`}>
                      {prob.difficulty}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                      <span className="border border-border/80 bg-secondary/40 px-2 py-0.5 text-foreground">
                        {prob.pattern}
                      </span>
                      {firstCompany && (
                        <span className="border border-border/60 bg-background/60 px-1.5 py-0.5 text-muted-foreground">
                          {firstCompany}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex min-h-10 items-center gap-1 rounded-[4px] border border-border bg-background px-3 font-mono text-xs font-medium text-foreground">
                      {isSolved ? "Review" : "Solve"}
                      <ArrowRight className="size-3" aria-hidden="true" />
                    </span>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Tablet / Desktop Table (>=768px) */}
          <section className="editorial-panel hidden min-w-0 max-w-full overflow-x-auto border md:block" aria-label="Coding problems list">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="border-b border-border/80 bg-background/60 font-mono text-[11px] uppercase text-muted-foreground">
              <tr>
                <th className="w-12 px-3 py-2.5 font-medium">Status</th>
                <th className="w-12 px-2 py-2.5 font-medium">#</th>
                <th className="px-3 py-2.5 font-medium">Problem</th>
                <th className="px-3 py-2.5 font-medium">Pattern</th>
                <th className="px-3 py-2.5 font-medium">Tier</th>
                <th className="w-24 px-3 py-2.5 font-medium">Level</th>
                <th className="px-3 py-2.5 font-medium">Companies</th>
                <th className="w-24 px-3 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.map((prob, idx) => {
                const isSolved = activity.solvedProblemIds.has(prob.id)
                const isAttempted = activity.attemptedProblemIds.has(prob.id)
                const companyList = prob.companyStyle
                  .split("/")
                  .map((c) => c.trim())
                  .filter(Boolean)
                const displayTier = prob.tier === "Product Engineering" ? "Product Core" : prob.tier
                const rowNum = prob.order ?? idx + 1

                return (
                  <tr
                    key={prob.id}
                    onClick={() => navigate(`/portal/assessments/${prob.id}`)}
                    className="group transition-colors hover:bg-background/70 cursor-pointer"
                  >
                    <td className="px-3 py-2.5">
                      {isSolved ? (
                        <CheckCircle2
                          className="size-4 text-[var(--success-ink)]"
                          aria-label="Solved"
                        />
                      ) : isAttempted ? (
                        <Clock
                          className="size-4 text-[var(--svg-blue-ink)]"
                          aria-label="Attempted"
                        />
                      ) : (
                        <Circle
                          className="size-4 text-muted-foreground/40"
                          aria-label="Unsolved"
                        />
                      )}
                    </td>
                    <td className="px-2 py-2.5 font-mono text-xs text-muted-foreground tabular-nums">
                      {rowNum}
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/portal/assessments/${prob.id}`)
                        }}
                        className="text-left font-semibold text-foreground group-hover:text-path-accent transition-colors cursor-pointer"
                      >
                        {prob.title}
                      </button>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-block border border-border/80 bg-secondary/40 px-2 py-0.5 font-mono text-[11px] text-foreground whitespace-nowrap">
                        {prob.pattern}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {displayTier}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-block border px-2 py-0.5 font-mono text-[11px] font-semibold ${DIFF_STYLES[prob.difficulty]}`}
                      >
                        {prob.difficulty}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {companyList.slice(0, 2).map((comp) => (
                          <span
                            key={comp}
                            className="border border-border/60 bg-background/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground whitespace-nowrap"
                          >
                            {comp}
                          </span>
                        ))}
                        {companyList.length > 2 && (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            +{companyList.length - 2}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-border bg-background px-2.5 py-1 font-mono text-xs font-medium text-foreground group-hover:border-accent group-hover:text-path-accent whitespace-nowrap">
                        {isSolved ? "Review" : "Solve"}
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </section>
        </>
      )}
    </div>
  )
}
