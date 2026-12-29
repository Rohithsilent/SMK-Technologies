import type { MouseEvent } from "react"
import BrandSignature from "@/components/BrandSignature"
import { useAuth } from "@/context/AuthContext"
import { programs } from "@/data/roadmaps"
import { getDefaultRouteForRole } from "@/types/lms"

type SiteFooterProps = {
  mode: "home" | "program" | "app"
  onNavigate?: (href: string) => void
}

export default function SiteFooter({ mode, onNavigate }: SiteFooterProps) {
  const { user, profile } = useAuth()
  const prefix = mode === "home" ? "" : "/"
  const workspaceHref = getDefaultRouteForRole(profile?.role)

  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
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
    <footer className="border-t border-border bg-background px-6 py-12 text-sm text-muted-foreground sm:px-10 sm:py-14">
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <BrandSignature href={`${prefix}#home`} compact onNavigate={onNavigate} />
          <p className="text-sm text-muted-foreground">
            Skills · Mentorship · Knowledge
          </p>
        </div>

        <div>
          <p className="mb-3 font-mono text-[11px] font-semibold text-foreground">
            Program Roadmaps
          </p>
          <ul className="grid gap-2.5">
            {programs.map((program) => {
              const href = `/programs/${program.slug}`
              return (
                <li key={program.slug}>
                  <a
                    href={href}
                    onClick={(e) => handleLinkClick(e, href)}
                    className="transition-colors hover:text-foreground"
                  >
                    {program.shortName}
                  </a>
                </li>
              )
            })}
          </ul>
        </div>

        <div>
          <p className="mb-3 font-mono text-[11px] font-semibold text-foreground">
            Lab &amp; Demos
          </p>
          <ul className="grid gap-2.5">
            <li>
              <a
                href="/diagnostic"
                onClick={(e) => handleLinkClick(e, "/diagnostic")}
                className="transition-colors hover:text-foreground"
              >
                5-Min Readiness Diagnostic
              </a>
            </li>
            <li>
              <a
                href="/demo"
                onClick={(e) => handleLinkClick(e, "/demo")}
                className="transition-colors hover:text-foreground"
              >
                Interactive Demo Hub
              </a>
            </li>
            <li>
              <a
                href="/demo/tpo"
                onClick={(e) => handleLinkClick(e, "/demo/tpo")}
                className="transition-colors hover:text-foreground"
              >
                TPO Analytics Demo
              </a>
            </li>
            <li>
              <a
                href="/demo/transcript/arjun-cse26"
                onClick={(e) => handleLinkClick(e, "/demo/transcript/arjun-cse26")}
                className="transition-colors hover:text-foreground"
              >
                Sample Verified Transcript
              </a>
            </li>
            <li>
              <a
                href="/verify"
                onClick={(e) => handleLinkClick(e, "/verify")}
                className="transition-colors hover:text-foreground"
              >
                Credential Verification
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-3 font-mono text-[11px] font-semibold text-foreground">
            Campus
          </p>
          <ul className="grid gap-2.5">
            <li>
              <a
                href={`${prefix}#approach`}
                onClick={(e) => handleLinkClick(e, `${prefix}#approach`)}
                className="transition-colors hover:text-foreground"
              >
                Live Code Sandbox
              </a>
            </li>
            <li>
              <a
                href={`${prefix}#campus`}
                onClick={(e) => handleLinkClick(e, `${prefix}#campus`)}
                className="transition-colors hover:text-foreground"
              >
                Custom Syllabus Brief
              </a>
            </li>
            <li>
              <a
                href={`${prefix}#contact`}
                onClick={(e) => handleLinkClick(e, `${prefix}#contact`)}
                className="transition-colors hover:text-foreground"
              >
                Campus Enquiry
              </a>
            </li>
            {user ? (
              <li>
                <a
                  href={workspaceHref}
                  onClick={(e) => handleLinkClick(e, workspaceHref)}
                  className="transition-colors hover:text-foreground"
                >
                  Open Portal
                </a>
              </li>
            ) : (
              <>
                <li>
                  <a
                    href="/register"
                    onClick={(e) => handleLinkClick(e, "/register")}
                    className="transition-colors hover:text-foreground"
                  >
                    Student Registration
                  </a>
                </li>
                <li>
                  <a
                    href="/login"
                    onClick={(e) => handleLinkClick(e, "/login")}
                    className="transition-colors hover:text-foreground"
                  >
                    Campus Sign In
                  </a>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col gap-3 border-t border-border/70 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} SMK TechVora · Skills · Mentorship · Knowledge</p>
        <a
          href={`${prefix}#home`}
          onClick={(e) => {
            e.preventDefault()
            const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
            window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" })
            const target = document.querySelector<HTMLElement>("header a[href], main, h1")
            target?.focus({ preventScroll: true })
          }}
          className="w-fit font-medium text-foreground/80 transition-colors hover:text-path-accent"
        >
          Back to top ↑
        </a>
      </div>
    </footer>
  )
}
