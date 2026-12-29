import { useEffect, useId, useRef, useState, type ComponentType, type ReactNode } from "react"
import { Check, HelpCircle } from "lucide-react"

type IconType = ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>

/**
 * Clickable `?` popover for progressive help disclosure.
 * Works on desktop and mobile; closes on outside click or Escape.
 */
export function InfoTip({
  label = "More info",
  children,
  align = "left",
  className = "",
}: {
  label?: string
  children: ReactNode
  align?: "left" | "right"
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLSpanElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false)
        triggerRef.current?.focus({ preventScroll: true })
      }
    }
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  return (
    <span ref={rootRef} className={`relative inline-flex items-center ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={(e) => {
          e.stopPropagation()
          setOpen((prev) => !prev)
        }}
        className="relative inline-flex size-6 items-center justify-center rounded-[4px] border border-border/80 bg-secondary/40 text-muted-foreground transition-colors before:absolute before:-inset-1.5 hover:border-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
      >
        <HelpCircle className="size-3.5" aria-hidden="true" />
      </button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={label}
          className={`absolute top-full z-40 mt-2 w-[min(18rem,calc(100vw-2rem))] border border-border bg-background p-3.5 text-left text-[13px] leading-relaxed text-foreground shadow-xl sm:w-80 ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {children}
        </div>
      )}
    </span>
  )
}

export interface KpiStripItem {
  label: string
  value: ReactNode
  tone?: "default" | "accent" | "blue" | "emerald"
  icon?: IconType
}

/**
 * Compact architectural KPI strip replacing multi-line summary text.
 */
export function KpiStrip({
  items,
  className = "",
}: {
  items: KpiStripItem[]
  className?: string
}) {
  const toneClass = (tone: KpiStripItem["tone"]) => {
    if (tone === "accent") return "text-path-accent"
    if (tone === "blue") return "text-[var(--svg-blue-ink)]"
    if (tone === "emerald") return "text-[var(--success-ink)]"
    return "text-foreground"
  }

  const colsClass =
    items.length === 1
      ? "grid-cols-1"
      : items.length === 2
        ? "grid-cols-2"
        : items.length === 3
          ? "grid-cols-2 sm:grid-cols-3"
          : "grid-cols-2 sm:grid-cols-4"

  return (
    <div
      className={`grid ${colsClass} divide-x divide-y divide-border/80 border border-border/80 bg-secondary/25 sm:divide-y-0 ${className}`}
    >
      {items.map((item, idx) => {
        const Icon = item.icon
        const spanClass = items.length === 3 && idx === 2 ? "col-span-2 sm:col-span-1" : ""
        return (
          <div key={item.label} className={`flex min-w-0 items-center justify-between gap-2 px-3.5 py-2.5 ${spanClass}`}>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-muted-foreground">{item.label}</p>
              <p className={`mt-0.5 text-base font-semibold tabular-nums ${toneClass(item.tone)}`}>
                {item.value}
              </p>
            </div>
            {Icon && <Icon className="size-4 shrink-0 text-muted-foreground/75" aria-hidden="true" />}
          </div>
        )
      })}
    </div>
  )
}

export interface StepStripItem {
  label: string
  meta?: string
}

/**
 * Horizontal step flow replacing "how it works" paragraphs.
 */
export function StepStrip({
  steps,
  activeIndex = -1,
  className = "",
}: {
  steps: StepStripItem[]
  activeIndex?: number
  className?: string
}) {
  return (
    <ol
      className={`flex flex-wrap items-center gap-2 ${className}`}
      aria-label="Process steps"
    >
      {steps.map((step, idx) => {
        const isDone = activeIndex > idx
        const isActive = activeIndex === idx
        return (
          <li key={step.label} className="inline-flex items-center gap-2">
            <div
              className={`inline-flex items-center gap-2 border px-3 py-1.5 text-[13px] ${
                isActive
                  ? "border-accent bg-[var(--coral-bg)] font-semibold text-foreground"
                  : isDone
                    ? "border-emerald-500/50 bg-emerald-500/10 text-foreground"
                    : "border-border/80 bg-secondary/25 text-muted-foreground"
              }`}
            >
              <span
                className={`inline-flex size-5 shrink-0 items-center justify-center rounded-[2px] font-mono text-[11px] font-semibold tabular-nums ${
                  isActive
                    ? "bg-[var(--coral-fill)] text-white"
                    : isDone
                      ? "bg-[var(--success-fill)] text-white"
                      : "bg-background/80 text-muted-foreground"
                }`}
              >
                {isDone ? <Check className="size-2.5" aria-hidden="true" /> : idx + 1}
              </span>
              <span className="whitespace-nowrap">{step.label}</span>
              {step.meta && (
                <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
                  {step.meta}
                </span>
              )}
            </div>
            {idx < steps.length - 1 && (
              <span className="hidden text-xs font-medium text-muted-foreground/65 sm:inline" aria-hidden="true">
                →
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/**
 * Compact empty state: icon + short label + optional InfoTip + 1 action.
 */
export function EmptyState({
  icon: Icon,
  title,
  help,
  action,
  className = "",
}: {
  icon: IconType
  title: string
  help?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 border border-dashed border-border/90 bg-secondary/15 px-5 py-8 text-center ${className}`}
    >
      <div className="inline-flex size-10 items-center justify-center border border-border bg-background text-path-accent">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <div className="flex items-center justify-center gap-1.5">
        <p className="text-[15px] font-medium text-foreground">{title}</p>
        {help && <InfoTip label={title}>{help}</InfoTip>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  )
}
