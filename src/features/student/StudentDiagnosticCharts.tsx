import { useState } from "react"
import type { DiagnosticAxesScores, DiagnosticAxis } from "@/lib/diagnosticTypes"
import {
  DIAGNOSTIC_AXIS_META,
  type DiagnosticTrendPoint,
} from "@/lib/studentDiagnosticHelpers"

const RADAR_CX = 170
const RADAR_CY = 148
const RADAR_R = 92

function radarPolar(idx: number, val: number): [number, number] {
  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / DIAGNOSTIC_AXIS_META.length
  const r = (Math.max(0, Math.min(100, val)) / 100) * RADAR_R
  return [RADAR_CX + r * Math.cos(angle), RADAR_CY + r * Math.sin(angle)]
}

function polygonPts(values: number[]): string {
  return values.map((v, i) => radarPolar(i, v).map((n) => n.toFixed(1)).join(",")).join(" ")
}

export function DiagnosticRadarComparison({
  latest,
  previous,
  compareLabel = "Previous",
}: {
  latest: DiagnosticAxesScores
  previous?: DiagnosticAxesScores | null
  compareLabel?: string
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null)
  const latestVals = DIAGNOSTIC_AXIS_META.map((m) => latest[m.key])
  const prevVals = previous ? DIAGNOSTIC_AXIS_META.map((m) => previous[m.key]) : null

  const activeMeta = activeIdx !== null ? DIAGNOSTIC_AXIS_META[activeIdx] : null
  const activeLatest = activeMeta ? latest[activeMeta.key] : null
  const activePrev = activeMeta && previous ? previous[activeMeta.key] : null
  const activeDelta =
    activeLatest !== null && activePrev !== null ? activeLatest - activePrev : null

  return (
    <div className="flex min-w-0 flex-col items-center">
      <svg
        viewBox="0 0 340 296"
        className="w-full max-w-[340px] select-none"
        role="img"
        aria-label="5-axis diagnostic skill comparison chart"
      >
        {[25, 50, 75, 100].map((level) => (
          <polygon
            key={level}
            points={polygonPts(DIAGNOSTIC_AXIS_META.map(() => level))}
            fill="none"
            stroke="var(--svg-stroke-soft)"
            strokeWidth={level === 100 ? "1.25" : "1"}
            strokeDasharray={level === 50 ? "3 3" : undefined}
          />
        ))}

        {DIAGNOSTIC_AXIS_META.map((_, idx) => {
          const [x, y] = radarPolar(idx, 100)
          return (
            <line
              key={idx}
              x1={RADAR_CX}
              y1={RADAR_CY}
              x2={x}
              y2={y}
              stroke="var(--svg-stroke-soft)"
              strokeWidth="1"
            />
          )
        })}

        {prevVals && (
          <polygon
            points={polygonPts(prevVals)}
            fill="var(--svg-blue-soft)"
            stroke="var(--svg-blue)"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            className="ws-area-fade"
          />
        )}

        <polygon
          points={polygonPts(latestVals)}
          fill="rgba(250, 64, 40, 0.22)"
          stroke="#FA4028"
          strokeWidth="2"
          className="ws-radar-poly"
        />

        {DIAGNOSTIC_AXIS_META.map((meta, idx) => {
          const val = latest[meta.key]
          const [px, py] = radarPolar(idx, val)
          const [lx, ly] = radarPolar(idx, 126)
          const isHot = activeIdx === idx
          return (
            <g
              key={meta.key}
              className="cursor-pointer focus:outline-none"
              tabIndex={0}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              onFocus={() => setActiveIdx(idx)}
              onBlur={() => setActiveIdx(null)}
              onClick={() => setActiveIdx((cur) => (cur === idx ? null : idx))}
            >
              <circle
                cx={px}
                cy={py}
                r={isHot ? 6 : 4.25}
                fill={isHot ? "#FFFFFF" : "#FA4028"}
                stroke="#FA4028"
                strokeWidth="2"
                className="ws-radar-dot"
              />
              <circle cx={px} cy={py} r="14" fill="transparent" />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                className="font-mono text-[11px] font-medium"
                fill={isHot ? "#FA4028" : "currentColor"}
              >
                {meta.shortLabel}
              </text>
            </g>
          )
        })}
      </svg>

      <div className="mt-1 flex min-h-8 w-full flex-wrap items-center justify-center gap-3 font-mono text-xs text-muted-foreground">
        {activeMeta ? (
          <span className="inline-flex flex-wrap items-center justify-center gap-2 border border-border bg-background/70 px-2.5 py-1 text-foreground">
            <strong className="font-semibold">{activeMeta.label}:</strong>
            <span className="text-path-accent tabular-nums">{activeLatest}%</span>
            {activePrev !== null && (
              <>
                <span className="text-muted-foreground">vs {activePrev}%</span>
                {activeDelta !== null && (
                  <span
                    className={`font-semibold tabular-nums ${
                      activeDelta > 0
                        ? "text-[var(--success-ink)]"
                        : activeDelta < 0
                          ? "text-path-accent"
                          : "text-muted-foreground"
                    }`}
                  >
                    {activeDelta > 0 ? `+${activeDelta}` : activeDelta}
                  </span>
                )}
              </>
            )}
          </span>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 bg-[#FA4028]" aria-hidden="true" />
              Latest
            </span>
            {prevVals && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-0 w-3.5 border-t-2 border-dashed border-[var(--svg-blue)]"
                  aria-hidden="true"
                />
                {compareLabel}
              </span>
            )}
          </>
        )}
      </div>

      <div className="mt-3 grid w-full grid-cols-2 gap-1.5 sm:grid-cols-5">
        {DIAGNOSTIC_AXIS_META.map((meta, idx) => {
          const val = latest[meta.key]
          const delta = previous ? val - previous[meta.key] : null
          return (
            <button
              key={meta.key}
              type="button"
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              onClick={() => setActiveIdx((cur) => (cur === idx ? null : idx))}
              className={`min-w-0 border px-2 py-1.5 text-center font-mono transition-colors cursor-pointer ${
                activeIdx === idx
                  ? "border-accent bg-[var(--coral-bg)]"
                  : "border-border/80 bg-background/50 hover:border-foreground/40"
              }`}
            >
              <span className="block truncate text-[11px] text-muted-foreground">
                {meta.shortLabel}
              </span>
              <span className="mt-0.5 flex items-center justify-center gap-1 text-xs font-semibold text-foreground tabular-nums">
                {val}%
                {delta !== null && delta !== 0 && (
                  <span
                    className={`text-[11px] ${
                      delta > 0 ? "text-[var(--success-ink)]" : "text-path-accent"
                    }`}
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function DiagnosticTrendChart({
  points,
  onSelectPoint,
}: {
  points: DiagnosticTrendPoint[]
  onSelectPoint?: (id: string) => void
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  if (points.length === 0) {
    return (
      <div className="flex min-h-[240px] flex-col items-center justify-center border border-dashed border-border/80 bg-background/40 px-4 py-8 text-center">
        <p className="font-mono text-xs text-muted-foreground">No check-in history yet</p>
        <p className="mt-1 text-sm text-foreground">Complete a check-in to start your trend line</p>
      </div>
    )
  }

  const W = 520
  const H = 220
  const padL = 34
  const padR = 18
  const padT = 18
  const padB = 34
  const innerW = W - padL - padR
  const innerH = H - padT - padB

  const xAt = (idx: number) =>
    points.length === 1
      ? padL + innerW / 2
      : padL + (idx / (points.length - 1)) * innerW
  const yAt = (score: number) =>
    padT + (1 - Math.max(0, Math.min(100, score)) / 100) * innerH

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(p.score).toFixed(1)}`)
    .join(" ")
  const areaPath =
    points.length > 1
      ? `${linePath} L${xAt(points.length - 1).toFixed(1)},${(padT + innerH).toFixed(1)} L${xAt(0).toFixed(1)},${(padT + innerH).toFixed(1)} Z`
      : ""

  const focused = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1]
  const labelStride = points.length <= 6 ? 1 : Math.ceil(points.length / 5)

  return (
    <div className="flex min-w-0 flex-col">
      <div className="mb-2 flex min-h-7 flex-wrap items-center justify-between gap-2 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-2 text-foreground">
          <strong className="tabular-nums">{focused.score}%</strong>
          <span
            className={`border px-1.5 py-0.5 text-[11px] font-semibold uppercase ${
              focused.isOfficial
                ? "border-accent/45 bg-[var(--coral-bg)] text-path-accent"
                : "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]"
            }`}
          >
            {focused.kindLabel}
          </span>
          <span className="text-muted-foreground">{focused.fullDate}</span>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 rounded-full bg-[#FA4028]" aria-hidden="true" />
            Official
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="inline-block size-2 rotate-45 bg-[var(--svg-blue)]"
              aria-hidden="true"
            />
            Drill
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label={`Diagnostic score trend across ${points.length} attempts`}
      >
        {[0, 50, 80, 100].map((tick) => {
          const y = yAt(tick)
          const isGuide = tick === 50 || tick === 80
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={tick === 80 ? "var(--svg-blue)" : "var(--svg-stroke-soft)"}
                strokeOpacity={tick === 80 ? 0.35 : 1}
                strokeWidth="1"
                strokeDasharray={isGuide ? "4 3" : undefined}
              />
              <text
                x={padL - 6}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                className="font-mono text-[11px]"
                fill="currentColor"
                opacity="0.6"
              >
                {tick}
              </text>
            </g>
          )
        })}

        {areaPath && <path d={areaPath} fill="rgba(250, 64, 40, 0.08)" className="ws-area-fade" />}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#FA4028"
            strokeWidth="2"
            strokeLinejoin="round"
            pathLength="1"
            className="ws-line-draw"
          />
        )}

        {points.map((pt, idx) => {
          const cx = xAt(idx)
          const cy = yAt(pt.score)
          const isHot = hoverIdx === idx || (hoverIdx === null && idx === points.length - 1)
          const showLabel = idx === 0 || idx === points.length - 1 || idx % labelStride === 0
          return (
            <g
              key={pt.id}
              className="cursor-pointer focus:outline-none"
              tabIndex={0}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              onFocus={() => setHoverIdx(idx)}
              onBlur={() => setHoverIdx(null)}
              onClick={() => {
                setHoverIdx(idx)
                onSelectPoint?.(pt.id)
              }}
            >
              {pt.isOfficial ? (
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHot ? 5.5 : 4}
                  fill={isHot ? "#FFFFFF" : "#FA4028"}
                  stroke="#FA4028"
                  strokeWidth="2"
                />
              ) : (
                <rect
                  x={cx - (isHot ? 4.5 : 3.5)}
                  y={cy - (isHot ? 4.5 : 3.5)}
                  width={isHot ? 9 : 7}
                  height={isHot ? 9 : 7}
                  transform={`rotate(45 ${cx} ${cy})`}
                  fill={isHot ? "#FFFFFF" : "var(--svg-blue)"}
                  stroke="var(--svg-blue)"
                  strokeWidth="2"
                />
              )}
              <circle cx={cx} cy={cy} r="14" fill="transparent" />
              {showLabel && (
                <text
                  x={cx}
                  y={H - 12}
                  textAnchor={
                    points.length === 1
                      ? "middle"
                      : idx === 0
                        ? "start"
                        : idx === points.length - 1
                          ? "end"
                          : "middle"
                  }
                  className="font-mono text-[11px]"
                  fill="currentColor"
                  opacity="0.65"
                >
                  {pt.label}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      {points.length === 1 && (
        <p className="mt-1 text-center font-mono text-[11px] text-muted-foreground">
          Take a drill or next check-in to plot growth over time
        </p>
      )}
    </div>
  )
}

export function getAxisColorClass(axis: DiagnosticAxis): string {
  switch (axis) {
    case "liveDebugging":
      return "border-accent/45 bg-[var(--coral-bg)] text-path-accent"
    case "complexityIntuition":
    case "codeTracing":
      return "border-[var(--svg-blue)]/40 bg-[var(--svg-blue-soft)] text-[var(--svg-blue-ink)]"
    default:
      return "border-border bg-secondary/40 text-foreground"
  }
}
