import { useEffect, useState } from "react"
import type { DiagnosticAxesScores } from "@/lib/diagnosticTypes"

interface SkillRadarChartProps {
  axes: DiagnosticAxesScores
  overallScore: number
  ciMargin: number
}

const AXIS_META: Array<{
  key: keyof DiagnosticAxesScores
  label: string
  shortLabel: string
}> = [
    { key: "problemSolving", label: "Problem Solving", shortLabel: "Patterns" },
    { key: "complexityIntuition", label: "Big-O & Complexity", shortLabel: "Big-O" },
    { key: "codeTracing", label: "Code Tracing", shortLabel: "Tracing" },
    { key: "liveDebugging", label: "Live Debugging", shortLabel: "Debug" },
    { key: "stackCoreCs", label: "Stack & Core CS", shortLabel: "Stack/CS" },
  ]

const CX = 170
const CY = 152
const MAX_R = 98

function polar(idx: number, value0to100: number): [number, number] {
  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXIS_META.length
  const r = (Math.max(0, Math.min(100, value0to100)) / 100) * MAX_R
  return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)]
}

function pointsString(values: number[]): string {
  return values.map((v, i) => polar(i, v).map((n) => n.toFixed(1)).join(",")).join(" ")
}

export function SkillRadarChart({ axes, overallScore, ciMargin }: SkillRadarChartProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null)

  const scoreValues = AXIS_META.map((m) => axes[m.key])
  const lowBandValues = AXIS_META.map(() => Math.max(5, overallScore - ciMargin))
  const highBandValues = AXIS_META.map(() => Math.min(98, overallScore + ciMargin))

  const focused = activeIdx !== null ? AXIS_META[activeIdx] : null

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 340 304"
        className="w-full max-w-[340px] select-none"
        role="img"
        aria-label={`5-axis skill radar chart. Overall ${overallScore} plus or minus ${ciMargin}.`}
      >
        {/* Concentric grid rings */}
        {[25, 50, 75, 100].map((level) => (
          <polygon
            key={level}
            points={pointsString(AXIS_META.map(() => level))}
            fill="none"
            stroke="var(--svg-stroke-soft)"
            strokeWidth={level === 100 ? "1.25" : "1"}
            strokeDasharray={level === 50 ? "3 3" : undefined}
          />
        ))}

        {/* Radial spokes */}
        {AXIS_META.map((_, idx) => {
          const [x, y] = polar(idx, 100)
          return (
            <line
              key={idx}
              x1={CX}
              y1={CY}
              x2={x}
              y2={y}
              stroke="var(--svg-stroke-soft)"
              strokeWidth="1"
            />
          )
        })}

        {/* Overall 90% CI band ring (subtle blue band) */}
        <polygon
          points={pointsString(highBandValues)}
          fill="var(--svg-blue-soft)"
          stroke="var(--svg-blue)"
          strokeOpacity="0.35"
          strokeWidth="1"
          strokeDasharray="4 3"
        />
        <polygon
          points={pointsString(lowBandValues)}
          fill="var(--surface-card)"
          fillOpacity="0.6"
          stroke="var(--svg-blue)"
          strokeOpacity="0.25"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {/* Student 5-axis polygon */}
        <polygon
          points={pointsString(scoreValues)}
          fill="rgba(250, 64, 40, 0.22)"
          stroke="#FA4028"
          strokeWidth="2"
        />

        {/* Vertex dots + interactive targets */}
        {AXIS_META.map((meta, idx) => {
          const val = axes[meta.key]
          const [px, py] = polar(idx, val)
          const [lx, ly] = polar(idx, 126)
          const isHot = activeIdx === idx
          return (
            <g
              key={meta.key}
              className="cursor-pointer"
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              onFocus={() => setActiveIdx(idx)}
              onBlur={() => setActiveIdx(null)}
              tabIndex={0}
              role="button"
              aria-label={`${meta.label}: ${val}%`}
            >
              <circle
                cx={px}
                cy={py}
                r={isHot ? 6 : 4.2}
                fill={isHot ? "#1D8CFF" : "#FA4028"}
                stroke="var(--surface-card)"
                strokeWidth="1.5"
              />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={isHot ? "var(--svg-blue-ink)" : "var(--svg-muted)"}
                fontSize="11"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fontWeight={isHot ? "700" : "600"}
              >
                {meta.shortLabel}
              </text>
            </g>
          )
        })}
      </svg>

      <div
        className="mt-1 flex min-h-[22px] w-full flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2 font-mono text-xs text-muted-foreground tabular-nums"
        aria-live="polite"
      >
        <span className="whitespace-nowrap">
          {focused ? (
            <>
              <strong className="text-foreground">{focused.label}</strong>: {axes[focused.key]}%
            </>
          ) : (
            "Hover an axis for detail"
          )}
        </span>
        <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 bg-[#FA4028]" aria-hidden="true" />
            You
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 border border-dashed border-[var(--svg-blue)] bg-[var(--svg-blue-soft)]" aria-hidden="true" />
            Range {Math.max(5, overallScore - ciMargin)}–{Math.min(98, overallScore + ciMargin)}
          </span>
        </span>
      </div>
    </div>
  )
}

const PREVIEW_FRAMES: number[][] = [
  [100, 60, 68, 56, 58],
  [64, 100, 58, 62, 66],
  [58, 64, 100, 66, 54],
  [62, 54, 64, 100, 68],
  [56, 68, 56, 62, 100],
]

const P_CX = 190
const P_CY = 152
const P_MAX_R = 92

function previewPolar(idx: number, value0to100: number): [number, number] {
  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXIS_META.length
  const r = (Math.max(0, Math.min(100, value0to100)) / 100) * P_MAX_R
  return [P_CX + r * Math.cos(angle), P_CY + r * Math.sin(angle)]
}

function previewLabelMeta(idx: number): { x: number; y: number; anchor: "start" | "middle" | "end" } {
  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXIS_META.length
  const r = P_MAX_R + 24
  const x = P_CX + r * Math.cos(angle)
  const y = P_CY + r * Math.sin(angle)
  if (idx === 0) return { x, y: y - 4, anchor: "middle" }
  if (idx === 1 || idx === 2) return { x: x + 4, y, anchor: "start" }
  return { x: x - 4, y, anchor: "end" }
}

/**
 * Smooth 60fps interpolated 5-axis SVG radar preview for the diagnostic setup page.
 * Displays zero invented student metrics — highlights how each axis is mapped.
 */
export function SkillRadarPreview({
  activeAxisIdx,
  onHoverAxis,
}: {
  activeAxisIdx?: number | null
  onHoverAxis?: (idx: number | null) => void
} = {}) {
  const [autoIdx, setAutoIdx] = useState(0)
  const [displayValues, setDisplayValues] = useState<number[]>(PREVIEW_FRAMES[0])
  const [sweepDeg, setSweepDeg] = useState(0)
  const [pingPhase, setPingPhase] = useState(0)

  const currentIdx = activeAxisIdx ?? autoIdx

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (prefersReduced) {
      setDisplayValues(PREVIEW_FRAMES[currentIdx])
      return
    }

    let rafId = 0
    let lastTs = performance.now()
    let elapsedSinceCycle = 0

    const tick = (now: number) => {
      const dt = Math.min(64, now - lastTs)
      lastTs = now

      // Smoothly interpolate polygon vertices (true SVG morphing!)
      setDisplayValues((prev) => {
        const dest = PREVIEW_FRAMES[currentIdx]
        let changed = false
        const next = prev.map((v, i) => {
          const diff = dest[i] - v
          if (Math.abs(diff) > 0.15) {
            changed = true
            return v + diff * Math.min(1, dt * 0.008)
          }
          return dest[i]
        })
        return changed ? next : prev
      })

      // Gentle radar sweep + sonar ring pulse
      if (activeAxisIdx === null || activeAxisIdx === undefined) {
        setSweepDeg((d) => (d + dt * 0.042) % 360)
        elapsedSinceCycle += dt
        if (elapsedSinceCycle > 2200) {
          elapsedSinceCycle = 0
          setAutoIdx((f) => (f + 1) % PREVIEW_FRAMES.length)
        }
      }
      setPingPhase((p) => (p + dt * 0.00095) % 1)

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [currentIdx, activeAxisIdx])

  const activeAxis = AXIS_META[currentIdx]
  // Exact vertex on the outer pentagon edge
  const [actPx, actPy] = previewPolar(currentIdx, 100)
  const pingRadius = 5 + pingPhase * 12
  const pingOpacity = (1 - pingPhase) * 0.6

  // Mathematically exact ray intersection with the regular pentagon edge (never leaks outside in any browser)
  const APOTHEM = P_MAX_R * Math.cos(Math.PI / 5)
  const pentagonPointAtDeg = (deg: number): [number, number] => {
    const localDeg = ((((deg + 90) % 72) + 72) % 72) - 36
    const r = APOTHEM / Math.cos((localDeg * Math.PI) / 180)
    const rad = (deg * Math.PI) / 180
    return [P_CX + r * Math.cos(rad), P_CY + r * Math.sin(rad)]
  }

  // Smooth fading radar sweep: 24 trailing slices whose outer edges hug the exact pentagon perimeter
  const SWEEP_TRAIL_DEG = 108
  const SWEEP_SLICES = 24
  const sweepSlices = Array.from({ length: SWEEP_SLICES }, (_, i) => {
    const t0 = i / SWEEP_SLICES
    const t1 = (i + 1) / SWEEP_SLICES
    const degA = sweepDeg - 90 - SWEEP_TRAIL_DEG * (1 - t0)
    const degB = sweepDeg - 90 - SWEEP_TRAIL_DEG * (1 - t1) + 0.5 // tiny overlap avoids hairline seams
    const pts: [number, number][] = [pentagonPointAtDeg(degA)]
    // Include any pentagon corner strictly between degA and degB so corners stay razor-sharp
    for (let k = -4; k <= 12; k++) {
      const vDeg = -90 + k * 72
      if (vDeg > degA && vDeg < degB) {
        pts.push(pentagonPointAtDeg(vDeg))
      }
    }
    pts.push(pentagonPointAtDeg(degB))
    const segs = pts.map(([x, y]) => `L ${x.toFixed(2)} ${y.toFixed(2)}`).join(" ")
    const opacity = Math.pow(t1, 2.4) * 0.28
    return {
      key: i,
      d: `M ${P_CX} ${P_CY} ${segs} Z`,
      opacity: Number(opacity.toFixed(3)),
    }
  })
  const [leadX, leadY] = pentagonPointAtDeg(sweepDeg - 90)

  return (
    <div className="flex flex-1 flex-col items-center justify-center">
      <svg
        viewBox="0 0 380 286"
        className="w-full max-w-[380px] select-none xl:max-w-[420px]"
        role="img"
        aria-label="Illustrative 5-axis diagnostic radar preview"
      >
        <defs>
          <radialGradient id="smk-radar-fill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FA4028" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#1D8CFF" stopOpacity="0.08" />
          </radialGradient>
        </defs>

        {/* Smooth angular fading radar sweep — mathematically bounded to the pentagon edges */}
        {(activeAxisIdx === null || activeAxisIdx === undefined) && (
          <g>
            {sweepSlices.map((s) => (
              <path key={s.key} d={s.d} fill="#1D8CFF" fillOpacity={s.opacity} />
            ))}
            <line
              x1={P_CX}
              y1={P_CY}
              x2={leadX.toFixed(2)}
              y2={leadY.toFixed(2)}
              stroke="#1D8CFF"
              strokeOpacity="0.65"
              strokeWidth="1.4"
            />
          </g>
        )}

        {/* Concentric grid rings */}
        {[25, 50, 75, 100].map((level) => (
          <polygon
            key={level}
            points={AXIS_META.map((_, i) => {
              const [x, y] = previewPolar(i, level)
              return `${x.toFixed(1)},${y.toFixed(1)}`
            }).join(" ")}
            fill="none"
            stroke="var(--svg-stroke-soft)"
            strokeWidth={level === 100 ? "1.25" : "1"}
            strokeDasharray={level === 50 ? "3 3" : undefined}
          />
        ))}

        {/* Radial spokes */}
        {AXIS_META.map((meta, idx) => {
          const [x, y] = previewPolar(idx, 100)
          const isActive = idx === currentIdx
          return (
            <line
              key={meta.key}
              x1={P_CX}
              y1={P_CY}
              x2={x}
              y2={y}
              stroke={isActive ? "#1D8CFF" : "var(--svg-stroke-soft)"}
              strokeWidth={isActive ? "1.6" : "1"}
            />
          )
        })}

        {/* Primary polygon & dashed CI contour (bounded to [0, 100], always inside pentagon) */}
        <g>
          <polygon
            points={AXIS_META.map((_, i) => {
              const [x, y] = previewPolar(i, Math.max(18, displayValues[i] - 18))
              return `${x.toFixed(1)},${y.toFixed(1)}`
            }).join(" ")}
            fill="none"
            stroke="var(--svg-blue)"
            strokeOpacity="0.5"
            strokeWidth="1.1"
            strokeDasharray="4 3"
          />

          <polygon
            points={AXIS_META.map((_, i) => {
              const [x, y] = previewPolar(i, displayValues[i])
              return `${x.toFixed(1)},${y.toFixed(1)}`
            }).join(" ")}
            fill="url(#smk-radar-fill)"
            stroke="#FA4028"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>

        {/* Expanding sonar ring on the exact active pentagon vertex */}
        <circle
          cx={actPx}
          cy={actPy}
          r={pingRadius}
          fill="none"
          stroke="#1D8CFF"
          strokeOpacity={pingOpacity}
          strokeWidth="1.5"
        />

        {/* Vertex dots + clean non-overlapping labels (active dot pinned to pentagon edge) */}
        {AXIS_META.map((meta, idx) => {
          const isActive = idx === currentIdx
          const [px, py] = previewPolar(idx, isActive ? 100 : displayValues[idx])
          const lbl = previewLabelMeta(idx)
          return (
            <g
              key={meta.key}
              className="cursor-pointer"
              onMouseEnter={() => {
                setAutoIdx(idx)
                onHoverAxis?.(idx)
              }}
              onMouseLeave={() => onHoverAxis?.(null)}
              onClick={() => {
                setAutoIdx(idx)
                onHoverAxis?.(idx)
              }}
            >
              <circle
                cx={px}
                cy={py}
                r={isActive ? 5.2 : 3.6}
                fill={isActive ? "#1D8CFF" : "#FA4028"}
                stroke="var(--surface-card)"
                strokeWidth="1.75"
              />
              <text
                x={lbl.x}
                y={lbl.y}
                textAnchor={lbl.anchor}
                dominantBaseline="middle"
                fill={isActive ? "var(--svg-blue-ink)" : "var(--svg-muted)"}
                fontSize="11.5"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fontWeight={isActive ? "700" : "500"}
              >
                {meta.shortLabel}
              </text>
            </g>
          )
        })}

        {/* Crisp center origin dot */}
        <circle cx={P_CX} cy={P_CY} r="2.2" fill="var(--svg-blue)" opacity="0.7" />
      </svg>

      <div className="mt-1 flex w-full items-center justify-between gap-2 border-t border-border/70 pt-2.5 font-mono text-[11px] text-muted-foreground">
        <span className="truncate">
          Axis: <strong className="text-foreground">{activeAxis.label}</strong>
        </span>
        <span className="shrink-0 border border-border/80 bg-background/60 px-1.5 py-0.5 uppercase text-[10px]">
          Preview
        </span>
      </div>
    </div>
  )
}
