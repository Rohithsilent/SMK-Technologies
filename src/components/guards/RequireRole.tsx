import type { ReactNode } from "react"
import { LogOut, RefreshCw } from "lucide-react"
import { Navigate, useLocation, useNavigate } from "react-router-dom"
import { VerifyEmailGate } from "@/components/guards/VerifyEmailGate"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import AccessDeniedPage from "@/pages/AccessDeniedPage"
import type { UserRole } from "@/types/lms"

interface RequireRoleProps {
  allowedRoles: UserRole[]
  requireVerifiedEmail?: boolean
  children: ReactNode
}

export function RequireRole({
  allowedRoles,
  requireVerifiedEmail = false,
  children,
}: RequireRoleProps) {
  const { user, profile, authReady, profileLoading, authError, refreshProfile, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (!authReady || profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <div
          role="status"
          className="inline-flex items-center gap-2.5 border border-border bg-secondary/40 px-6 py-4 font-mono text-sm text-muted-foreground"
        >
          <RefreshCw className="size-4 animate-spin text-path-accent" aria-hidden="true" />
          Verifying campus session...
        </div>
      </div>
    )
  }

  if (!user) {
    const next = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <div role="alert" className="editorial-panel max-w-md border p-6 text-center">
          <p className="font-mono text-sm font-semibold text-path-accent">
            Profile Unavailable
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {authError ? "We couldn't verify your campus profile right now. Try again or sign out." : "Could not load your account profile from Firestore."}
          </p>
          {import.meta.env.DEV && authError && (
            <p className="mt-2 border border-border/80 bg-background/60 px-3 py-2 font-mono text-xs text-muted-foreground break-words">
              {authError}
            </p>
          )}
          <div className="mt-5 flex flex-col flex-wrap items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
            <Button type="button" size="sm" onClick={() => void refreshProfile()} className="w-full sm:w-auto">
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry Loading Profile
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void logout().then(() => navigate("/login"))}
              className="w-full text-muted-foreground hover:text-foreground sm:w-auto"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Sign Out
            </Button>
          </div>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-[4px] px-3 py-1.5 text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-path-accent hover:underline cursor-pointer sm:min-h-9"
          >
            Back to Home
          </button>
        </div>
      </div>
    )
  }

  if (!allowedRoles.includes(profile.role)) {
    return (
      <AccessDeniedPage
        requiredRoles={allowedRoles}
        onNavigate={(href) => navigate(href)}
      />
    )
  }

  if (requireVerifiedEmail && !user.emailVerified) {
    return <VerifyEmailGate onNavigate={(href) => navigate(href)} />
  }

  return <>{children}</>
}
