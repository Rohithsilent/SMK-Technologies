import { useEffect, useState } from "react"
import { CheckCircle2, LogOut, MailCheck, RefreshCw } from "lucide-react"
import SiteFooter from "@/components/SiteFooter"
import SiteHeader from "@/components/SiteHeader"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { getRoleLabel } from "@/types/lms"

interface VerifyEmailGateProps {
  onNavigate: (href: string) => void
}

const RESEND_COOLDOWN_SECONDS = 30

export function VerifyEmailGate({ onNavigate }: VerifyEmailGateProps) {
  const { user, profile, resendVerificationEmail, refreshProfile, logout } = useAuth()
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  async function handleResend() {
    if (cooldown > 0) return
    setBusy(true)
    setNotice(null)
    try {
      await resendVerificationEmail()
      setCooldown(RESEND_COOLDOWN_SECONDS)
      setNotice({
        tone: "success",
        text: "Verification email sent. Check your inbox and spam folder.",
      })
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not send verification email.",
      })
    } finally {
      setBusy(false)
    }
  }

  async function handleRefresh() {
    setBusy(true)
    setNotice(null)
    try {
      const result = await refreshProfile()
      if (!result.emailVerified) {
        setNotice({
          tone: "error",
          text: "Email is not verified yet. Open the link from your inbox, then click Refresh.",
        })
      }
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not refresh verification status.",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader mode="app" onNavigate={onNavigate} />

      <main className="flex flex-1 items-center justify-center px-4 pt-24 pb-16 sm:px-8">
        <div className="editorial-panel w-full max-w-xl border p-5 text-center sm:p-8">
          <div className="mx-auto flex size-12 items-center justify-center border border-accent/45 bg-[var(--coral-bg)] text-path-accent">
            <MailCheck className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-3xl text-foreground sm:text-4xl">Verify your email</h1>
          <p className="mt-2 break-all font-mono text-sm text-muted-foreground">
            {user?.email} · {profile ? getRoleLabel(profile.role) : "Protected role"}
          </p>

          {notice && (
            <p
              role={notice.tone === "error" ? "alert" : "status"}
              className={`mt-4 flex items-center justify-center gap-2 border px-3 py-2 font-mono text-sm ${
                notice.tone === "error"
                  ? "border-accent/55 bg-[var(--coral-bg)] text-foreground"
                  : "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
              }`}
            >
              {notice.tone === "success" && (
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{notice.text}</span>
            </p>
          )}

          <div className="mt-7 flex flex-col flex-wrap items-stretch justify-center gap-2.5 sm:flex-row sm:items-center sm:gap-3">
            <Button
              type="button"
              disabled={busy}
              onClick={() => void handleRefresh()}
              className="w-full sm:w-auto"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              I&apos;ve Verified — Refresh
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy || cooldown > 0}
              onClick={() => void handleResend()}
              className="w-full sm:w-auto"
            >
              {cooldown > 0
                ? `Resend in ${cooldown}s`
                : "Resend Verification Email"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                void logout().then(() => onNavigate("/login"))
              }}
              className="w-full text-muted-foreground hover:text-foreground sm:w-auto"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Sign Out
            </Button>
          </div>
        </div>
      </main>

      <SiteFooter mode="app" onNavigate={onNavigate} />
    </div>
  )
}
