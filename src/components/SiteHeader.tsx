import { useEffect, useRef, useState, type MouseEvent } from "react"
import { ArrowUpRight, LogOut, Menu, User, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import BrandSignature from "@/components/BrandSignature"
import ThemeToggle from "@/components/ThemeToggle"
import { useAuth } from "@/context/AuthContext"
import { useFocusTrap } from "@/hooks/useMotion"
import { getInitials } from "@/lib/utils"
import { getDefaultRouteForRole } from "@/types/lms"

type SiteHeaderProps = {
  mode: "home" | "program" | "app" | "workspace"
  activePath?: string
  workspaceLabel?: string
  profileHref?: string
  hideMobileMenu?: boolean
  onNavigate?: (href: string) => void
}

const OBSERVED_SECTIONS = ["home", "programs", "approach", "campus", "contact"] as const

export default function SiteHeader({
  mode,
  activePath = "",
  workspaceLabel,
  profileHref,
  hideMobileMenu = false,
  onNavigate,
}: SiteHeaderProps) {
  const { user, profile, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState<string>("home")
  const drawerRef = useRef<HTMLElement>(null)

  const prefix = mode === "home" ? "" : "/"
  const workspaceHref = getDefaultRouteForRole(profile?.role)
  const isWorkspace = mode === "workspace"
  const needsProfileCompletion = Boolean(
    user && profile?.role === "student" && !profile.onboardingComplete,
  )
  const resolvedProfileHref =
    profileHref ??
    (profile?.role === "tpo"
      ? "/tpo/profile"
      : profile?.role === "mentor"
        ? "/mentor/profile"
        : profile?.role === "admin"
          ? "/admin/profile"
          : "/portal/profile")
  const isProfileActive =
    activePath === resolvedProfileHref || activePath.endsWith("/profile")
  const userInitials = getInitials(profile?.fullName || user?.displayName || "", "")

  useFocusTrap(menuOpen && !hideMobileMenu, drawerRef, () => setMenuOpen(false))

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    if (mode !== "home") return
    let rafId: number | null = null

    const updateActiveSection = () => {
      rafId = null
      const triggerY = Math.min(window.innerHeight * 0.35, 320)
      let current: string = "home"

      for (const id of OBSERVED_SECTIONS) {
        const el = document.getElementById(id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= triggerY) {
          current = id
        }
      }

      // If scrolled near the very bottom of the page, mark contact active
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        current = "contact"
      }

      setActiveSection(current)
    }

    const onScrollOrResize = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(updateActiveSection)
    }

    updateActiveSection()
    window.addEventListener("scroll", onScrollOrResize, { passive: true })
    window.addEventListener("resize", onScrollOrResize, { passive: true })

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener("scroll", onScrollOrResize)
      window.removeEventListener("resize", onScrollOrResize)
    }
  }, [mode])

  useEffect(() => {
    if (!menuOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [menuOpen])

  const navItems = [
    {
      id: "programs",
      label: "Programs",
      href: `${prefix}#programs`,
      active: mode === "program" || (mode === "home" && activeSection === "programs"),
    },
    {
      id: "approach",
      label: "How it works",
      href: `${prefix}#approach`,
      active: mode === "home" && activeSection === "approach",
    },
    {
      id: "campus",
      label: "For colleges",
      href: `${prefix}#campus`,
      active: mode === "home" && activeSection === "campus",
    },
    {
      id: "contact",
      label: "Contact",
      href: `${prefix}#contact`,
      active: mode === "home" && activeSection === "contact",
    },
    {
      id: "about",
      label: "About",
      href: "/about",
      active: activePath.startsWith("/about"),
    },
    {
      id: "demo",
      label: "Demo",
      href: "/demo",
      active: activePath.startsWith("/demo"),
    },
  ]

  function handleNavClick(event: MouseEvent<HTMLAnchorElement>, href: string, closeDrawer = false) {
    if (closeDrawer) setMenuOpen(false)
    if (
      !onNavigate ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return
    }
    event.preventDefault()
    onNavigate(href)
  }

  return (
    <>
      <header
        className={`site-header fixed inset-x-0 top-0 z-40 w-full ${
          isScrolled || mode !== "home" || menuOpen ? "is-scrolled" : ""
        }`}
      >
        <div className="flex h-16 w-full items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-8 xl:px-10">
          <div className="min-w-0 justify-self-start">
            <BrandSignature
              href={isWorkspace && !activePath.startsWith("/demo") ? workspaceHref : "/"}
              onNavigate={onNavigate}
            />
          </div>

          {isWorkspace ? (
            <div className="hidden items-center justify-self-center lg:flex">
              {workspaceLabel && (
                <span className="border border-border/80 bg-secondary/40 px-3 py-1 text-xs font-medium text-muted-foreground">
                  {workspaceLabel}
                </span>
              )}
            </div>
          ) : (
            <nav
              className="hidden items-center gap-5 justify-self-center lg:flex xl:gap-8"
              aria-label="Main navigation"
            >
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  aria-current={
                    item.active
                      ? item.href.includes("#")
                        ? "location"
                        : "page"
                      : undefined
                  }
                  className={`relative whitespace-nowrap py-1 text-[15px] transition-colors duration-200 hover:text-foreground ${
                    item.active ? "font-medium text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -bottom-0.5 h-[2px] bg-accent transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] origin-left ${
                      item.active ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </a>
              ))}
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-2 justify-self-end sm:gap-3">
            <ThemeToggle />
            {isWorkspace && user ? (
              <a
                href={resolvedProfileHref}
                onClick={(e) => handleNavClick(e, resolvedProfileHref)}
                aria-current={isProfileActive ? "page" : undefined}
                aria-label="Profile"
                className={`inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-[4px] border px-2 text-sm font-medium transition-colors sm:px-2.5 sm:pr-3 ${
                  isProfileActive
                    ? "border-accent bg-[var(--coral-bg)] text-foreground"
                    : "border-border text-foreground hover:border-accent"
                }`}
              >
                <span className="inline-flex size-6 items-center justify-center rounded-[2px] bg-[var(--coral-fill)] font-mono text-xs font-semibold text-white">
                  {userInitials || <User className="size-3.5" aria-hidden="true" />}
                </span>
                <span className="sr-only whitespace-nowrap sm:not-sr-only">Profile</span>
              </a>
            ) : !user ? (
              <>
                <a
                  href="/login"
                  onClick={(e) => handleNavClick(e, "/login")}
                  className={`hidden whitespace-nowrap px-2.5 py-1.5 text-sm font-medium transition-colors hover:text-foreground sm:inline-flex ${
                    activePath.startsWith("/login") || activePath.startsWith("/forgot-password")
                      ? "text-path-accent"
                      : "text-muted-foreground"
                  }`}
                >
                  Sign in
                </a>
                <Button
                  asChild
                  variant="default"
                  className="hidden h-9 whitespace-nowrap px-4 text-sm sm:inline-flex"
                >
                  <a href="/register" onClick={(e) => handleNavClick(e, "/register")}>
                    Register <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                </Button>
              </>
            ) : (
              <Button
                asChild
                variant="default"
                className="hidden h-9 whitespace-nowrap px-4 text-xs sm:inline-flex sm:text-sm"
              >
                <a
                  href={needsProfileCompletion ? "/register" : workspaceHref}
                  onClick={(e) =>
                    handleNavClick(e, needsProfileCompletion ? "/register" : workspaceHref)
                  }
                >
                  {needsProfileCompletion ? "Complete Profile" : "Open Portal"}{" "}
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </Button>
            )}
            {!hideMobileMenu && (
              <button
                type="button"
                className={`inline-flex size-10 items-center justify-center rounded-[4px] border border-border text-foreground transition-colors hover:border-accent hover:text-path-accent lg:hidden cursor-pointer ${
                  menuOpen ? "invisible" : ""
                }`}
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                aria-controls="site-mobile-navigation"
                onClick={() => setMenuOpen(true)}
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {!hideMobileMenu && (
        <>
          {/* Dimmed Backdrop */}
          <div
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
            className={`fixed inset-0 z-30 bg-[var(--modal-scrim)] backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
              menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
          />

          {/* Animated Mobile Sheet */}
          <nav
            ref={drawerRef}
            id="site-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-hidden={!menuOpen}
            aria-label="Mobile navigation"
            {...(!menuOpen ? { inert: true } : {})}
            className={`site-header-drawer fixed inset-x-0 top-0 z-50 border-b border-border px-4 pb-5 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:px-6 lg:hidden ${
              menuOpen
                ? "translate-y-0 opacity-100 pointer-events-auto"
                : "-translate-y-4 opacity-0 pointer-events-none"
            }`}
          >
            <div className="mb-3 flex h-16 items-center justify-between border-b border-border/70">
              <BrandSignature
                href={isWorkspace && !activePath.startsWith("/demo") ? workspaceHref : "/"}
                tabIndex={menuOpen ? 0 : -1}
                onNavigate={(href) => {
                  setMenuOpen(false)
                  onNavigate?.(href)
                }}
              />
              <button
                type="button"
                tabIndex={menuOpen ? 0 : -1}
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex size-10 items-center justify-center rounded-[4px] border border-border text-foreground transition-colors hover:border-accent hover:text-path-accent cursor-pointer"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {isWorkspace ? (
                <>
                  <a
                    href={workspaceHref}
                    tabIndex={menuOpen ? 0 : -1}
                    onClick={(e) => handleNavClick(e, workspaceHref, true)}
                    className="flex min-h-11 items-center justify-between rounded-[4px] px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-foreground/[0.06]"
                  >
                    <span>Dashboard</span>
                  </a>
                  {user && (
                    <>
                      <a
                        href={resolvedProfileHref}
                        tabIndex={menuOpen ? 0 : -1}
                        onClick={(e) => handleNavClick(e, resolvedProfileHref, true)}
                        className="flex min-h-11 items-center justify-between rounded-[4px] px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-foreground/[0.06]"
                      >
                        <span>Profile</span>
                        <User className="size-4 text-path-accent" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        tabIndex={menuOpen ? 0 : -1}
                        onClick={() => {
                          setMenuOpen(false)
                          void logout().then(() => onNavigate?.("/login"))
                        }}
                        className="flex min-h-11 w-full items-center justify-between rounded-[4px] px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground cursor-pointer"
                      >
                        <span>Sign out</span>
                        <LogOut className="size-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <>
                  {navItems.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      tabIndex={menuOpen ? 0 : -1}
                      aria-current={
                        item.active
                          ? item.href.includes("#")
                            ? "location"
                            : "page"
                          : undefined
                      }
                      onClick={(e) => handleNavClick(e, item.href, true)}
                      className={`flex min-h-11 items-center justify-between rounded-[4px] px-3 py-2.5 text-sm transition-colors hover:bg-foreground/[0.06] ${
                        item.active ? "font-medium text-path-accent" : "text-foreground"
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.active && (
                        <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                      )}
                    </a>
                  ))}
                </>
              )}
              {!isWorkspace && !user ? (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" className="min-h-11">
                    <a
                      href="/login"
                      tabIndex={menuOpen ? 0 : -1}
                      onClick={(e) => handleNavClick(e, "/login", true)}
                    >
                      Sign in
                    </a>
                  </Button>
                  <Button asChild variant="default" className="min-h-11">
                    <a
                      href="/register"
                      tabIndex={menuOpen ? 0 : -1}
                      onClick={(e) => handleNavClick(e, "/register", true)}
                    >
                      <span>Register</span>
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                  </Button>
                </div>
              ) : !isWorkspace ? (
                <Button asChild variant="default" className="mt-2 min-h-11 justify-between">
                  <a
                    href={needsProfileCompletion ? "/register" : workspaceHref}
                    tabIndex={menuOpen ? 0 : -1}
                    onClick={(e) =>
                      handleNavClick(e, needsProfileCompletion ? "/register" : workspaceHref, true)
                    }
                  >
                    <span>{needsProfileCompletion ? "Complete Profile" : "Open Portal"}</span>
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </a>
                </Button>
              ) : null}
            </div>
          </nav>
        </>
      )}
    </>
  )
}
