import { useEffect, useState, type ComponentType, type ReactNode } from "react"
import { ArrowLeft, ChevronRight, LogOut, Menu, ShieldCheck, X } from "lucide-react"
import { InfoTip } from "@/components/ui/visual-primitives"
import SiteHeader from "@/components/SiteHeader"
import { getInitials } from "@/lib/utils"

export interface WorkspaceNavItem {
  label: string
  href: string
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>
  active: boolean
}

export interface WorkspaceNavGroup {
  heading: string
  items: WorkspaceNavItem[]
}

export interface WorkspaceFooterStat {
  label: string
  value: string
}

interface WorkspaceShellProps {
  activePath: string
  roleBadge: string
  identityTitle: string
  identityMeta: string
  profileHref?: string
  identityActions?: ReactNode
  navGroups: WorkspaceNavGroup[]
  footerStats?: WorkspaceFooterStat[]
  footerNote?: string
  eyebrow?: string
  title: ReactNode
  subtitle?: string
  statusChips?: ReactNode
  helpContent?: ReactNode
  helpLabel?: string
  headerActions?: ReactNode
  banner?: ReactNode
  onNavigate: (href: string) => void
  onSignOut?: () => void
  showBackToHome?: boolean
  children: ReactNode
}

export default function WorkspaceShell({
  activePath,
  roleBadge,
  identityTitle,
  identityMeta,
  profileHref,
  identityActions,
  navGroups,
  footerStats,
  footerNote = "SMK TechVora",
  eyebrow: _eyebrow,
  title,
  subtitle,
  statusChips,
  helpContent,
  helpLabel,
  headerActions,
  banner,
  onNavigate,
  onSignOut,
  showBackToHome = true,
  children,
}: WorkspaceShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [drawerOpen])

  useEffect(() => {
    if (!drawerOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [drawerOpen])

  function handleNav(href: string) {
    setDrawerOpen(false)
    onNavigate(href)
  }

  const initials = getInitials(identityTitle, "S")

  const renderRailContent = (showCloseButton = false) => (
    <>
      <div className="flex flex-col gap-5 p-4">
        {showCloseButton && (
          <div className="flex items-center justify-between border-b border-border/70 pb-3">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase text-path-accent">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              {roleBadge}
            </span>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close workspace menu"
              className="inline-flex size-10 items-center justify-center rounded-[4px] border border-border text-foreground hover:border-accent cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Compact Identity Card */}
        {profileHref ? (
          <div className="space-y-2">
            <a
              href={profileHref}
              onClick={(e) => {
                e.preventDefault()
                handleNav(profileHref)
              }}
              aria-current={activePath.startsWith(profileHref) ? "page" : undefined}
              className={`group flex items-center gap-3 border p-3 transition-colors ${
                activePath.startsWith(profileHref)
                  ? "border-accent bg-[var(--coral-bg)]"
                  : "border-border/80 bg-background/60 hover:border-accent"
              }`}
            >
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[2px] bg-[var(--coral-fill)] font-mono text-sm font-semibold text-white">
                {initials || "S"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-foreground">{identityTitle}</p>
                <p className="truncate text-xs text-muted-foreground">{identityMeta}</p>
              </div>
              <ChevronRight
                className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-path-accent"
                aria-hidden="true"
              />
            </a>
            {identityActions && <div className="space-y-1.5">{identityActions}</div>}
          </div>
        ) : (
          <div className="border border-border/80 bg-background/60 p-3.5">
            <p className="text-xs font-semibold text-path-accent">{roleBadge}</p>
            <p className="mt-1 truncate text-[15px] font-semibold text-foreground">{identityTitle}</p>
            <p className="truncate font-mono text-xs text-muted-foreground">{identityMeta}</p>
            {identityActions && <div className="mt-3 space-y-1.5">{identityActions}</div>}
          </div>
        )}

        {/* Role-Specific Navigation Groups */}
        {navGroups.map((group, groupIdx) => {
          const headingId = `${showCloseButton ? "drawer" : "rail"}-nav-group-${groupIdx}`
          return (
            <div key={group.heading}>
              <p id={headingId} className="mb-2 px-2 text-xs font-medium text-muted-foreground">
                {group.heading}
              </p>
              <nav aria-labelledby={headingId} className="grid gap-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <a
                      key={`${group.heading}-${item.href}`}
                      href={item.href}
                      onClick={(e) => {
                        e.preventDefault()
                        handleNav(item.href)
                      }}
                      aria-current={item.active ? "page" : undefined}
                      className={`ws-nav-item flex min-h-11 items-center gap-2.5 rounded-[4px] border px-3 py-2 text-sm font-medium lg:min-h-0 ${
                        item.active
                          ? "border-accent bg-[var(--coral-bg)] text-foreground"
                          : "border-transparent text-muted-foreground hover:border-border/80 hover:bg-background/50 hover:text-foreground"
                      }`}
                    >
                      <Icon
                        className={`size-4 shrink-0 lg:size-3.5 ${
                          item.active ? "text-path-accent" : "text-muted-foreground"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      <span className="ws-nav-pip shrink-0" aria-hidden="true" />
                    </a>
                  )
                })}
              </nav>
            </div>
          )
        })}
      </div>

      {/* Optional Telemetry Footer + Home Link */}
      <div className="border-t border-border/80 p-4">
        {footerStats && footerStats.length > 0 && (
          <div
            className={`grid gap-1.5 border border-border/80 bg-background/55 p-2.5 text-center font-mono ${
              footerStats.length >= 4
                ? "grid-cols-2"
                : footerStats.length === 3
                  ? "grid-cols-3"
                  : footerStats.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-1"
            }`}
          >
            {footerStats.map((stat, idx) => (
              <div
                key={stat.label}
                className={`min-w-0 ${
                  idx > 0 && (footerStats.length < 4 || idx % 2 === 1)
                    ? "border-l border-border/70 pl-1"
                    : ""
                }`}
              >
                <p className="truncate text-[11px] uppercase text-muted-foreground">{stat.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className={`${footerStats && footerStats.length > 0 ? "mt-3" : ""} flex items-center justify-between gap-2`}>
          {showBackToHome && (
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault()
                handleNav("/")
              }}
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-path-accent"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Home
            </a>
          )}
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-path-accent cursor-pointer"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Sign out
            </button>
          )}
        </div>
      </div>
    </>
  )

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      <div className="print:hidden">
        <SiteHeader
          mode="workspace"
          activePath={activePath}
          workspaceLabel={roleBadge}
          profileHref={profileHref}
          hideMobileMenu
          onNavigate={onNavigate}
        />
      </div>

      <div className="flex w-full min-w-0 flex-1 flex-col pt-16 lg:flex-row print:pt-0">
        {/* Mobile Workspace Bar: Single slide-out drawer trigger + role label */}
        <div className="flex items-center gap-2.5 border-b border-border/80 bg-secondary/35 px-3 py-1.5 sm:px-4 lg:hidden print:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open workspace menu drawer"
            aria-expanded={drawerOpen}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-[4px] border border-border/80 bg-background/60 text-foreground transition-colors hover:border-accent cursor-pointer"
          >
            <Menu className="size-4" aria-hidden="true" />
          </button>
          <span className="inline-flex min-w-0 items-center gap-2 truncate text-sm font-semibold text-foreground">
            <ShieldCheck className="size-3.5 shrink-0 text-path-accent" aria-hidden="true" />
            <span className="truncate">{roleBadge}</span>
          </span>
        </div>

        {/* Desktop Sticky Left Navigation Rail (>=1024px) */}
        <aside
          aria-label={`${roleBadge} navigation`}
          className="hidden w-full shrink-0 flex-col justify-between border-r border-border/80 bg-secondary/35 lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:w-64 lg:overflow-y-auto print:hidden"
        >
          {renderRailContent(false)}
        </aside>

        {/* Mobile Slide-Out Menu Drawer (<1024px) */}
        <div
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
          className={`fixed inset-0 z-50 bg-[var(--modal-scrim)] backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${
            drawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-hidden={!drawerOpen}
          aria-label={`${roleBadge} menu drawer`}
          className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(18.5rem,86vw)] flex-col justify-between overflow-y-auto border-r border-border bg-background shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:hidden ${
            drawerOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
          }`}
        >
          {renderRailContent(true)}
        </aside>

        {/* Functional Workspace Canvas */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="relative border-b border-border/80 bg-background px-4 py-3.5 sm:px-6 sm:py-4 lg:px-8 print:px-0 print:pt-0">
            <span key={activePath} className="ws-header-rule print:hidden" aria-hidden="true" />
            <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
                <h1
                  key={`title-${activePath}`}
                  className="ws-view-enter font-display text-2xl leading-none tracking-[-0.02em] text-foreground sm:text-[40px]"
                >
                  {title}
                </h1>
                {(helpContent || subtitle) && (
                  <InfoTip label={helpLabel ?? (typeof title === "string" ? `About ${title}` : "Page details")}>
                    {helpContent ?? subtitle}
                  </InfoTip>
                )}
                {statusChips && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {statusChips}
                  </div>
                )}
              </div>
              {headerActions && (
                <div className="flex flex-wrap items-center gap-2 print:hidden">
                  {headerActions}
                </div>
              )}
            </div>
            {banner && <div className="ws-status-enter mt-3 print:hidden">{banner}</div>}
          </header>

          <main
            key={activePath}
            className="ws-view-enter min-w-0 flex-1 px-3 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6 print:px-0"
          >
            {children}
          </main>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-4 py-3.5 font-mono text-xs text-muted-foreground sm:px-6 lg:px-8 print:hidden">
            <span>{footerNote}</span>
            <span>Skills · Mentorship · Knowledge</span>
          </footer>
        </div>
      </div>
    </div>
  )
}
