import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react"
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Code2,
  Cpu,
  GraduationCap,
  Layers,
  Lock,
  ShieldCheck,
  Terminal,
  Users,
} from "lucide-react"
import SiteFooter from "@/components/SiteFooter"
import SiteHeader from "@/components/SiteHeader"
import { Button } from "@/components/ui/button"

type ArchId = "frontend" | "security" | "execution" | "signals"

interface TeamMember {
  id: "founder" | "tech"
  index: string
  name: string
  role: string
  image: string
  imageAlt: string
  objectPosition: string
  accent: string
  badgeBg: string
  accentTone: "accent" | "blue"
  tag: string
  quote: string
  story: string
  focusAreas: { label: string; detail: string }[]
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "founder",
    index: "01",
    name: "Sunarikani Manoj Kumar",
    role: "Founder",
    image: "/team/manoj-kumar.jpg",
    imageAlt: "Portrait of Sunarikani Manoj Kumar, Founder of SMK TechVora",
    objectPosition: "50% 18%",
    accent: "#FA4028",
    badgeBg: "var(--coral-fill)",
    accentTone: "accent",
    tag: "Vision & Campus",
    quote:
      "Students don’t struggle because they can’t code — they struggle because nobody walks them from theory to real practice.",
    story:
      "I started SMK TechVora because too many sharp B.Tech students graduate knowing definitions instead of how to build and debug real software. We built our tracks around hands-on labs, clear mentorship, and what colleges actually need for placements.",
    focusAreas: [
      { label: "Training Vision", detail: "Practical Python, DSA, Full-Stack & AI tracks" },
      { label: "Campus Partnerships", detail: "TPO & faculty cohort alignment" },
      { label: "Mentorship Standards", detail: "Hands-on labs, drills & capstone reviews" },
      { label: "Placement Focus", detail: "Authentic B.Tech hiring preparation" },
    ],
  },
  {
    id: "tech",
    index: "02",
    name: "Pullola Rohith",
    role: "Technical Lead & Platform Architect",
    image: "/team/pullola-rohith.jpg",
    imageAlt: "Portrait of Pullola Rohith, Technical Lead and Platform Architect at SMK TechVora",
    objectPosition: "50% 12%",
    accent: "#1D8CFF",
    badgeBg: "var(--blue-fill)",
    accentTone: "blue",
    tag: "Platform & Systems",
    quote:
      "Every tool a student touches should feel fast, sharp, and effortless — even on a slow campus connection.",
    story:
      "I build and run everything technical behind SMK TechVora — this website, all four role dashboards, the live multi-language coding runner, backend APIs, and security rules. My goal is simple: keep the engineering quiet and dependable so learners and mentors can focus on real work.",
    focusAreas: [
      { label: "Web & LMS Architecture", detail: "React 19 SPA across 4 role dashboards" },
      { label: "Live Execution Engines", detail: "In-browser Python/JS & multi-language OAs" },
      { label: "Security & RBAC", detail: "Firebase Auth & default-deny Firestore rules" },
      { label: "Infrastructure & Deploys", detail: "Serverless proxies, CI checks & performance" },
    ],
  },
]

const PILLARS = [
  {
    key: "Skills",
    tone: "accent" as const,
    icon: Code2,
    line: "Runnable code labs & structured tracks.",
  },
  {
    key: "Mentorship",
    tone: "blue" as const,
    icon: Users,
    line: "Live check-ins, doubt queues & rubric reviews.",
  },
  {
    key: "Knowledge",
    tone: "emerald" as const,
    icon: GraduationCap,
    line: "Interactive roadmaps & verified transcripts.",
  },
]

const ARCH_LAYERS: {
  id: ArchId
  index: string
  label: string
  short: string
  icon: typeof Layers
  accent: string
  badgeBg: string
  headline: string
  stack: string[]
  checks: string[]
}[] = [
  {
    id: "frontend",
    index: "01",
    label: "Frontend & LMS",
    short: "4 isolated role portals",
    icon: Layers,
    accent: "#FA4028",
    badgeBg: "var(--coral-fill)",
    headline: "Client-side SPA tuned for speed across college laptops and phones.",
    stack: ["React 19", "TypeScript", "Vite 7", "Tailwind CSS v4", "CodeMirror 6"],
    checks: [
      "Separate lazy-loaded bundles for Student, TPO, Mentor & Admin",
      "Isolated /demo sandbox with zero Auth or Firestore writes",
      "Dual-theme tokens with WCAG contrast & reduced-motion support",
    ],
  },
  {
    id: "security",
    index: "02",
    label: "Auth & Security",
    short: "Default-deny RBAC",
    icon: Lock,
    accent: "#1D8CFF",
    badgeBg: "var(--blue-fill)",
    headline: "Strict role isolation enforced in both routes and database rules.",
    stack: ["Firebase Auth", "Cloud Firestore", "Security Rules", "HMAC Tokens"],
    checks: [
      "Verified email gates for elevated TPO, Mentor & Admin consoles",
      "Public /verify transcripts never expose personal email or phone",
      "Server-verified cohort invite codes and signed diagnostic tokens",
    ],
  },
  {
    id: "execution",
    index: "03",
    label: "Execution Engines",
    short: "4-language live runner",
    icon: Terminal,
    accent: "#10B981",
    badgeBg: "var(--success-fill)",
    headline: "Real test-case grading without forcing students to install compilers.",
    stack: ["Pyodide (Python)", "Sandboxed JS", "Judge0 / Piston", "C++17 & Java 17"],
    checks: [
      "In-browser Python & JS evaluation with timeout guards",
      "Serverless /api/execute proxy for compiled C++17 & Java 17",
      "Unified harness powers landing sandbox, diagnostics & timed OAs",
    ],
  },
  {
    id: "signals",
    index: "04",
    label: "Campus Signals",
    short: "Audit-ready reporting",
    icon: ShieldCheck,
    accent: "#FA4028",
    badgeBg: "var(--coral-fill)",
    headline: "Real classroom activity rolled directly into TPO placement visibility.",
    stack: ["LeetCode GraphQL", "Rotating 20s QR", "NAAC/NBA CSV", "Printable PDF"],
    checks: [
      "Bio-verified LeetCode handles synced with recent AC checks",
      "Live 6-character rotating session QR for classroom attendance",
      "Cohort readiness tiers & bottleneck heatmaps exported cleanly",
    ],
  },
]

function PortraitPlate({
  member,
  align,
}: {
  member: TeamMember
  align: "left" | "right"
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef(0)

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    const node = frameRef.current
    if (!node) return
    if (!window.matchMedia("(pointer: fine)").matches) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const rect = node.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const relX = (e.clientX - rect.left) / rect.width
    const relY = (e.clientY - rect.top) / rect.height
    const tiltY = (relX - 0.5) * 6.5
    const tiltX = (0.5 - relY) * 6.5

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current)
    rafRef.current = window.requestAnimationFrame(() => {
      node.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`)
      node.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`)
      node.style.setProperty("--spot-x", `${(relX * 100).toFixed(1)}%`)
      node.style.setProperty("--spot-y", `${(relY * 100).toFixed(1)}%`)
    })
  }

  function handlePointerLeave() {
    const node = frameRef.current
    if (!node) return
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current)
    node.style.setProperty("--tilt-x", "0deg")
    node.style.setProperty("--tilt-y", "0deg")
  }

  return (
    <div
      data-align={align}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ "--plate-accent": member.accent } as CSSProperties}
      className="editorial-portrait-stage mx-auto w-full lg:mx-0"
    >
      {/* Offset Hairline Print Registration Backplate */}
      <div className="editorial-portrait-backplate" aria-hidden="true" />

      {/* Main Equal-Scale 4:5 Portrait Frame */}
      <div ref={frameRef} className="editorial-portrait-frame">
        <span className="editorial-portrait-rule" aria-hidden="true" />

        {/* Corner Registration Reticles */}
        <svg
          viewBox="0 0 12 12"
          aria-hidden="true"
          className="editorial-reticle left-2.5 top-2.5"
        >
          <path d="M6 0v12M0 6h12" stroke="currentColor" strokeWidth="1" />
        </svg>
        <svg
          viewBox="0 0 12 12"
          aria-hidden="true"
          className="editorial-reticle right-2.5 top-2.5"
        >
          <path d="M6 0v12M0 6h12" stroke="currentColor" strokeWidth="1" />
        </svg>

        <img
          src={member.image}
          alt={member.imageAlt}
          loading="eager"
          decoding="async"
          style={{ objectPosition: member.objectPosition }}
          className="editorial-portrait-img"
        />

        {/* Harmonizing Film Wash + Specular Sheen + Stipple Edge Band */}
        <div className="editorial-portrait-wash" aria-hidden="true" />
        <div className="editorial-portrait-sheen" aria-hidden="true" />
        <div className="editorial-portrait-stipple" aria-hidden="true" />

        {/* Bottom Index Plate Inside Frame */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 flex items-end justify-between gap-3">
          <span
            className="inline-flex items-center px-2.5 py-1 font-mono text-[11px] font-semibold text-white"
            style={{ backgroundColor: member.badgeBg }}
          >
            {member.index} · {member.tag}
          </span>
          <span
            aria-hidden="true"
            className="font-display text-4xl leading-none text-white/95 tabular-nums drop-shadow-[0_2px_10px_rgba(2,6,36,0.75)]"
          >
            {member.index}
          </span>
        </div>
      </div>
    </div>
  )
}

export default function AboutPage({ onNavigate }: { onNavigate: (href: string) => void }) {
  const [activeArchId, setActiveArchId] = useState<ArchId>("frontend")

  useEffect(() => {
    document.title = "About SMK TechVora — Mission & Builders"
  }, [])

  const activeArch = ARCH_LAYERS.find((a) => a.id === activeArchId) ?? ARCH_LAYERS[0]
  const [founder, techLead] = TEAM_MEMBERS

  return (
    <div className="overflow-x-clip bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only border border-transparent focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-[4px] focus:border-accent focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-lg"
      >
        Skip to main content
      </a>

      <SiteHeader mode="app" activePath="/about" onNavigate={onNavigate} />

      <main id="main-content" tabIndex={-1} className="pt-16 outline-none">
        {/* ─── Band 1: Company Aim Manifesto ─── */}
        <section className="px-4 pb-14 pt-12 sm:px-8 sm:pb-20 sm:pt-16 lg:px-10 lg:pt-20">
          <div className="mx-auto max-w-7xl min-w-0">
            <div className="grid gap-8 border-b border-border/80 pb-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:gap-12">
              <h1 className="animate-fade-rise font-display text-[clamp(2.5rem,5.4vw,4.75rem)] font-normal leading-[0.94] tracking-[-0.035em] text-foreground">
                Built for real <em className="hero-em not-italic">engineering.</em>
                <br />
                Measured by <em className="hero-em not-italic">readiness.</em>
              </h1>

              <div className="animate-fade-rise-delay min-w-0 lg:border-l lg:border-border/80 lg:pl-8">
                <div className="mb-4 h-px w-12 bg-accent" aria-hidden="true" />
                <p className="max-w-md text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
                  SMK TechVora bridges B.Tech classrooms and campus hiring with runnable labs,
                  structured tracks, and transparent cohort analytics.
                </p>
              </div>
            </div>

            {/* 3-Pillar Motto Ledger */}
            <div className="mt-8 grid gap-3 sm:grid-cols-3 sm:gap-4">
              {PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon
                return (
                  <div
                    key={pillar.key}
                    data-tone={pillar.tone}
                    className="ws-stagger-item editorial-kpi flex flex-col justify-between gap-3 p-5"
                    style={{ "--ws-delay": `${idx * 45}ms` } as CSSProperties}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-3xl leading-none text-foreground">
                        {pillar.key}
                      </span>
                      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </div>
                    <p className="text-sm text-muted-foreground">{pillar.line}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ─── Band 2: Equal-Scale Alternating Magazine Spreads ─── */}
        <section
          aria-labelledby="leadership-heading"
          className="border-t border-border/80 bg-secondary px-4 py-16 sm:px-8 sm:py-24 lg:px-10"
        >
          <div className="mx-auto max-w-7xl min-w-0">
            <div className="mb-12 flex flex-col gap-4 border-b border-border/80 pb-6 lg:flex-row lg:items-end lg:justify-between">
              <h2
                id="leadership-heading"
                className="font-display text-balance text-4xl leading-[0.96] tracking-[-0.02em] sm:text-5xl lg:text-[3.5rem]"
              >
                The people behind <em className="hero-em not-italic">SMK TechVora.</em>
              </h2>
              <span className="shrink-0 font-mono text-xs text-muted-foreground sm:text-[13px]">
                Two builders · Vision &amp; Engineering
              </span>
            </div>

            {/* Spread 01 — Founder (Portrait LEFT | Story RIGHT) */}
            <article className="grid items-center gap-8 lg:grid-cols-[400px_1fr] lg:gap-14 xl:gap-16">
              <PortraitPlate member={founder} align="left" />

              <div className="min-w-0">
                <div className="border-b border-border/80 pb-4">
                  <h3 className="font-display text-4xl leading-[1.02] tracking-[-0.02em] text-foreground sm:text-5xl">
                    {founder.name}
                  </h3>
                  <p className="mt-1.5 font-mono text-xs font-semibold text-path-accent sm:text-[13px]">
                    {founder.role}
                  </p>
                </div>

                <blockquote className="mt-6 font-display text-pretty text-2xl leading-[1.22] text-foreground sm:text-[1.9rem]">
                  “{founder.quote}”
                </blockquote>

                <p className="mt-4 max-w-[62ch] text-pretty text-sm leading-7 text-muted-foreground sm:text-[15px]">
                  {founder.story}
                </p>

                <dl className="mt-7 grid gap-x-8 divide-y divide-border/70 border-y border-border/70 sm:grid-cols-2 sm:divide-y-0">
                  {founder.focusAreas.map((area, idx) => (
                    <div
                      key={area.label}
                      className={`py-3.5 ${
                        idx >= 2 ? "sm:border-t sm:border-border/70" : ""
                      }`}
                    >
                      <dt className="flex items-center gap-2 font-mono text-xs font-semibold text-foreground">
                        <Check className="size-3.5 shrink-0 text-path-accent" aria-hidden="true" />
                        {area.label}
                      </dt>
                      <dd className="mt-1 pl-5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                        {area.detail}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </article>

            {/* Vertical Hairline Thread Connecting Vision -> Engineering */}
            <div
              aria-hidden="true"
              className="my-12 flex items-center justify-center gap-4 lg:my-16"
            >
              <span className="h-px flex-1 bg-border/80" />
              <span className="inline-flex items-center gap-2 border border-border/80 bg-background/60 px-3 py-1 font-mono text-[11px] font-medium text-muted-foreground">
                <span className="size-1.5 bg-accent" />
                Vision &amp; Curriculum
                <ArrowRight className="size-3 text-muted-foreground" />
                Platform &amp; Code
                <span className="size-1.5 bg-[var(--svg-blue)]" />
              </span>
              <span className="h-px flex-1 bg-border/80" />
            </div>

            {/* Spread 02 — Technical Lead (Story LEFT | EQUAL Portrait RIGHT; Photo FIRST on mobile) */}
            <article className="grid items-center gap-8 lg:grid-cols-[1fr_400px] lg:gap-14 xl:gap-16">
              <div className="order-2 min-w-0 lg:order-1">
                <div className="border-b border-border/80 pb-4">
                  <h3 className="font-display text-4xl leading-[1.02] tracking-[-0.02em] text-foreground sm:text-5xl">
                    {techLead.name}
                  </h3>
                  <p className="mt-1.5 font-mono text-xs font-semibold text-[var(--svg-blue-ink)] sm:text-[13px]">
                    {techLead.role}
                  </p>
                </div>

                <blockquote className="mt-6 font-display text-pretty text-2xl leading-[1.22] text-foreground sm:text-[1.9rem]">
                  “{techLead.quote}”
                </blockquote>

                <p className="mt-4 max-w-[62ch] text-pretty text-sm leading-7 text-muted-foreground sm:text-[15px]">
                  {techLead.story}
                </p>

                <dl className="mt-7 grid gap-x-8 divide-y divide-border/70 border-y border-border/70 sm:grid-cols-2 sm:divide-y-0">
                  {techLead.focusAreas.map((area, idx) => (
                    <div
                      key={area.label}
                      className={`py-3.5 ${
                        idx >= 2 ? "sm:border-t sm:border-border/70" : ""
                      }`}
                    >
                      <dt className="flex items-center gap-2 font-mono text-xs font-semibold text-foreground">
                        <Check
                          className="size-3.5 shrink-0 text-[var(--svg-blue-ink)]"
                          aria-hidden="true"
                        />
                        {area.label}
                      </dt>
                      <dd className="mt-1 pl-5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                        {area.detail}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="order-1 lg:order-2">
                <PortraitPlate member={techLead} align="right" />
              </div>
            </article>
          </div>
        </section>

        {/* ─── Band 3: What Powers SMK TechVora ─── */}
        <section
          aria-labelledby="architecture-heading"
          className="border-t border-border/80 bg-background px-4 py-16 sm:px-8 sm:py-24 lg:px-10"
        >
          <div className="mx-auto max-w-7xl min-w-0">
            <div className="mb-10 flex flex-col gap-4 border-b border-border/80 pb-6 lg:flex-row lg:items-end lg:justify-between">
              <h2
                id="architecture-heading"
                className="font-display text-balance text-4xl leading-[0.96] tracking-[-0.02em] sm:text-5xl lg:text-[3.5rem]"
              >
                What powers <em className="hero-em not-italic">SMK TechVora.</em>
              </h2>
              <span className="inline-flex shrink-0 items-center gap-2 font-mono text-xs text-muted-foreground sm:text-[13px]">
                <Cpu className="size-3.5 text-[var(--svg-blue-ink)]" aria-hidden="true" />
                Engineered in-house · Live production stack
              </span>
            </div>

            {/* 4-Node Connected Strip */}
            <div className="relative grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ARCH_LAYERS.map((layer, idx) => {
                const Icon = layer.icon
                const isActive = activeArchId === layer.id
                return (
                  <button
                    key={layer.id}
                    type="button"
                    aria-pressed={isActive}
                    data-active={isActive ? "true" : "false"}
                    onClick={() => setActiveArchId(layer.id)}
                    style={{ "--node-accent": layer.accent } as CSSProperties}
                    className="arch-node flex min-w-0 flex-col justify-between gap-4 p-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:p-5"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className="inline-flex size-6 items-center justify-center rounded-[2px] font-mono text-xs font-semibold tabular-nums"
                        style={
                          isActive
                            ? { backgroundColor: layer.badgeBg, color: "#FFFFFF" }
                            : undefined
                        }
                      >
                        <span className={!isActive ? "text-muted-foreground" : ""}>
                          {layer.index}
                        </span>
                      </span>
                      <Icon
                        className={`size-4 shrink-0 ${
                          isActive ? "text-foreground" : "text-muted-foreground"
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-2xl leading-tight text-foreground">
                        {layer.label}
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {layer.short}
                      </p>
                    </div>
                    {idx < ARCH_LAYERS.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 bg-background p-0.5 text-muted-foreground/75 lg:inline-flex"
                      >
                        <ArrowRight className="size-3" />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Active Architecture Spec Panel */}
            <div className="editorial-panel mt-5 border p-5 sm:p-7" aria-live="polite">
              <div
                key={activeArch.id}
                className="ws-view-enter grid gap-6 lg:grid-cols-[0.92fr_1.08fr] lg:items-start"
              >
                <div className="min-w-0">
                  <h3 className="font-display text-balance text-3xl leading-[1.1] text-foreground">
                    {activeArch.headline}
                  </h3>
                  <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
                    <span
                      className="inline-flex items-center px-2 py-0.5 font-semibold text-white"
                      style={{ backgroundColor: activeArch.badgeBg }}
                    >
                      {activeArch.index} · {activeArch.label}
                    </span>
                    <span>{activeArch.short}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {activeArch.stack.map((tech) => (
                      <span
                        key={tech}
                        className="border border-border/80 bg-secondary/45 px-2.5 py-1 font-mono text-xs text-foreground"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <ul className="grid gap-2.5 lg:border-l lg:border-border/80 lg:pl-7">
                  {activeArch.checks.map((check) => (
                    <li
                      key={check}
                      className="flex items-start gap-2.5 border border-border/70 bg-background/50 px-3.5 py-3 text-sm leading-relaxed text-foreground/90"
                    >
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-[var(--success-ink)]"
                        aria-hidden="true"
                      />
                      <span>{check}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Band 4: Closing CTA ─── */}
        <section className="border-t border-border/80 bg-muted px-4 py-14 sm:px-8 sm:py-20 lg:px-10">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="mb-4 h-px w-12 bg-accent" aria-hidden="true" />
              <h2 className="font-display text-balance text-4xl leading-[0.98] tracking-[-0.02em] text-foreground sm:text-5xl">
                Ready to see it in <em className="hero-em not-italic">action?</em>
              </h2>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button asChild variant="default" className="w-full sm:w-auto">
                <a
                  href="/diagnostic"
                  onClick={(e) => {
                    e.preventDefault()
                    onNavigate("/diagnostic")
                  }}
                >
                  Take Adaptive Diagnostic <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="outline" className="w-full sm:w-auto">
                <a
                  href="/#contact"
                  onClick={(e) => {
                    e.preventDefault()
                    onNavigate("/#contact")
                  }}
                >
                  Start a campus conversation <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter mode="app" onNavigate={onNavigate} />
    </div>
  )
}
