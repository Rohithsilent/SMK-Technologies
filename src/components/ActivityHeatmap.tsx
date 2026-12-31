import { useEffect, useMemo, useRef, useState } from "react"
import { Flame } from "lucide-react"
import { buildHeatmapWeeks } from "@/lib/codingActivity"

export interface ActivityHeatmapProps {
  dailyActivity: Record<string, number>
  totalSubmissions: number
  activeDays: number
  currentStreak: number
  longestStreak: number
  solvedByDifficulty?: { easy: number; medium: number; hard: number }
  totalByDifficulty?: { easy: number; medium: number; hard: number }
  sampleLabel?: string
  compact?: boolean
  referenceDay?: string
}

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-border/35 border-border/50",
  1: "bg-accent/25 border-accent/40",
  2: "bg-accent/50 border-accent/60",
  3: "bg-accent/75 border-accent/85",
  4: "bg-accent border-accent",
}

const DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""]

export function ActivityHeatmap({
  dailyActivity,
  totalSubmissions,
  activeDays,
  currentStreak,
  longestStreak,
  solvedByDifficulty,
  totalByDifficulty,
  sampleLabel,
  compact = false,
  referenceDay,
}: ActivityHeatmapProps) {
  const weeks = useMemo(
    () => buildHeatmapWeeks(dailyActivity, referenceDay),
    [dailyActivity, referenceDay],
  )
  const [hovered, setHovered] = useState<{ date: string; count: number } | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollLeft = el.scrollWidth
  }, [weeks.length])

  const totalSolved = solvedByDifficulty
    ? solvedByDifficulty.easy + solvedByDifficulty.medium + solvedByDifficulty.hard
    : 0
  const totalAvailable = totalByDifficulty
    ? totalByDifficulty.easy + totalByDifficulty.medium + totalByDifficulty.hard
    : 0

  return (
    <section
      className={`editorial-panel min-w-0 max-w-full border ${compact ? "p-4" : "p-5"}`}
      aria-label="Coding activity heatmap"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-foreground">
            <Flame className="size-4 text-path-accent" aria-hidden="true" />
            <span className="tabular-nums">{totalSubmissions}</span>
            <span className="text-muted-foreground font-normal">
              submission{totalSubmissions === 1 ? "" : "s"}
            </span>
          </span>
          {sampleLabel && (
            <span className="border border-accent/40 bg-[var(--coral-bg)] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-path-accent">
              {sampleLabel}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs tabular-nums">
          <span className="text-muted-foreground">
            Streak <strong className="text-foreground">{currentStreak}d</strong>
          </span>
          <span className="text-muted-foreground">
            Max <strong className="text-foreground">{longestStreak}d</strong>
          </span>
          <span className="text-muted-foreground">
            Active <strong className="text-foreground">{activeDays}d</strong>
          </span>
        </div>
      </div>

      <div ref={scrollRef} className="mt-4 min-w-0 max-w-full overflow-x-auto pb-1">
        <div
          className="grid w-full min-w-[680px] gap-y-1.5"
          style={{ gridTemplateColumns: `28px minmax(0, 1fr)` }}
        >
          {/* Spacer + Month labels */}
          <div aria-hidden="true" />
          <div
            className="grid items-end gap-[3px] text-[11px] font-mono text-muted-foreground"
            style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="min-w-0 overflow-visible whitespace-nowrap">
                {week.monthLabel ?? ""}
              </div>
            ))}
          </div>

          {/* Weekday labels */}
          <div className="grid grid-rows-7 gap-[3px] pr-1.5 text-[11px] font-mono leading-none text-muted-foreground">
            {DAY_LABELS.map((lbl, idx) => (
              <span key={idx} className="flex items-center">
                {lbl}
              </span>
            ))}
          </div>

          {/* 52-53 week fluid grid */}
          <div
            className="grid gap-[3px]"
            style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
            role="grid"
            aria-label="365-day submission activity"
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-[3px]" role="row">
                {week.cells.map((cell) => {
                  if (!cell.inWindow) {
                    return (
                      <div
                        key={cell.date}
                        className="aspect-square w-full"
                        aria-hidden="true"
                      />
                    )
                  }
                  const tipText = `${cell.date}: ${cell.count} submission${cell.count === 1 ? "" : "s"}`
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      role="gridcell"
                      title={tipText}
                      aria-label={tipText}
                      onMouseEnter={() => setHovered({ date: cell.date, count: cell.count })}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered({ date: cell.date, count: cell.count })}
                      onBlur={() => setHovered(null)}
                      className={`aspect-square w-full rounded-none border transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-125 focus-visible:scale-125 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground cursor-pointer ${LEVEL_CLASSES[cell.level]}`}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
        <span className="min-h-[16px] tabular-nums" aria-live="polite">
          {hovered
            ? `${hovered.date} · ${hovered.count} submission${hovered.count === 1 ? "" : "s"}`
            : "Past 365 days"}
        </span>

        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={`inline-block size-[10px] rounded-none border ${LEVEL_CLASSES[lvl]}`}
              aria-hidden="true"
            />
          ))}
          <span>More</span>
        </div>
      </div>

      {solvedByDifficulty && totalByDifficulty && totalAvailable > 0 && (
        <div className="mt-4 grid gap-3 border-t border-border/80 pt-3.5 sm:grid-cols-4">
          <div className="flex flex-col justify-center">
            <span className="font-mono text-xs text-muted-foreground">Solved</span>
            <span className="font-display text-3xl leading-tight text-foreground tabular-nums">
              {totalSolved}
              <span className="font-mono text-sm text-muted-foreground">/{totalAvailable}</span>
            </span>
          </div>

          {[
            {
              label: "Easy",
              done: solvedByDifficulty.easy,
              total: totalByDifficulty.easy,
              bar: "bg-emerald-500",
              ink: "text-[var(--success-ink)]",
            },
            {
              label: "Medium",
              done: solvedByDifficulty.medium,
              total: totalByDifficulty.medium,
              bar: "bg-[var(--svg-blue)]",
              ink: "text-[var(--svg-blue-ink)]",
            },
            {
              label: "Hard",
              done: solvedByDifficulty.hard,
              total: totalByDifficulty.hard,
              bar: "bg-accent",
              ink: "text-path-accent",
            },
          ].map((row) => {
            const pct = row.total > 0 ? Math.min(100, Math.round((row.done / row.total) * 100)) : 0
            return (
              <div key={row.label} className="flex flex-col justify-center gap-1.5">
                <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                  <span className={`font-semibold ${row.ink}`}>{row.label}</span>
                  <span className="text-foreground">
                    {row.done}
                    <span className="text-muted-foreground">/{row.total}</span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden bg-border/45">
                  <div
                    className={`ws-meter-x h-full ${row.bar}`}
                    style={{ transform: `scaleX(${pct / 100})` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
