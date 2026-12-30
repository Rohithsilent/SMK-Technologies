import { ArrowRight, LogOut, ShieldAlert } from "lucide-react"
import SiteFooter from "@/components/SiteFooter"
import SiteHeader from "@/components/SiteHeader"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { getDefaultRouteForRole, getRoleLabel, type UserRole } from "@/types/lms"

interface AccessDeniedPageProps {
  requiredRoles: UserRole[]
  onNavigate: (href: string) => void
}

export default function AccessDeniedPage({ requiredRoles, onNavigate }: AccessDeniedPageProps) {
  const { profile, logout } = useAuth()
  const currentRole = profile?.role ?? "student"
  const ownHome = getDefaultRouteForRole(currentRole)

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader mode="app" onNavigate={onNavigate} />

      <main className="flex flex-1 items-center justify-center px-4 pt-24 pb-16 sm:px-8">
        <div className="editorial-panel w-full max-w-xl border p-5 text-center sm:p-8">
          <div className="mx-auto flex size-12 items-center justify-center border border-accent/45 bg-[var(--coral-bg)] text-path-accent">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-3xl text-foreground sm:text-4xl">Access Denied</h1>
          <p className="mt-2 break-words font-mono text-sm text-muted-foreground">
            {getRoleLabel(currentRole)} → requires {requiredRoles.map(getRoleLabel).join(" / ")}
          </p>

          <div className="mt-7 flex flex-col flex-wrap items-stretch justify-center gap-2.5 sm:flex-row sm:items-center sm:gap-3">
            <Button
              type="button"
              onClick={() => onNavigate(ownHome)}
              className="w-full cursor-pointer sm:w-auto"
            >
              Go to My Dashboard <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <button
              type="button"
              onClick={() => {
                void logout().then(() => onNavigate("/login"))
              }}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-[4px] border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-accent hover:text-foreground cursor-pointer sm:min-h-10 sm:w-auto"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Sign Out &amp; Switch Account
            </button>
          </div>
        </div>
      </main>

      <SiteFooter mode="app" onNavigate={onNavigate} />
    </div>
  )
}
