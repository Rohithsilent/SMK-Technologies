import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { doc, serverTimestamp, updateDoc } from "firebase/firestore"
import { AlertCircle, CheckCircle2, LogOut, Save, ShieldCheck } from "lucide-react"
import { InfoTip, KpiStrip, type KpiStripItem } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { db } from "@/lib/firebase"
import { getInitials } from "@/lib/utils"

const INPUT_CLASS =
  "min-h-11 w-full min-w-0 rounded-[4px] border border-border bg-background/80 px-3 py-2 text-base text-foreground placeholder:text-muted-foreground/70 outline-none transition-colors focus:border-accent sm:min-h-10 sm:text-sm"

const LABEL_CLASS = "mb-1.5 block text-[13px] font-medium text-muted-foreground"

export function AccountProfileView({
  roleLabel,
  kpis,
  extraMeta,
  onSignOut,
}: {
  roleLabel: string
  kpis?: KpiStripItem[]
  extraMeta?: ReactNode
  onSignOut: () => void
}) {
  const { user, profile, setProfileState } = useAuth()
  const [fullName, setFullName] = useState(profile?.fullName ?? "")
  const [phone, setPhone] = useState(profile?.phone ?? "")
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)

  useEffect(() => {
    if (!profile) return
    setFullName(profile.fullName ?? "")
    setPhone(profile.phone ?? "")
  }, [profile])

  const initials = getInitials(profile?.fullName || user?.displayName || "", "U")
  const isDirty =
    fullName.trim() !== (profile?.fullName ?? "").trim() ||
    phone.trim() !== (profile?.phone ?? "").trim()

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setFeedback(null)
    const nextName = fullName.trim()
    if (!nextName) {
      setFeedback({ ok: false, msg: "Name is required." })
      return
    }
    if (!user || !db) {
      setFeedback({ ok: false, msg: "Not connected." })
      return
    }
    setSaving(true)
    try {
      await updateDoc(doc(db, "users", user.uid), {
        fullName: nextName,
        phone: phone.trim(),
        updatedAt: serverTimestamp(),
      })
      if (profile) {
        setProfileState({
          ...profile,
          fullName: nextName,
          phone: phone.trim(),
        })
      }
      setFeedback({ ok: true, msg: "Profile saved." })
    } catch {
      setFeedback({
        ok: false,
        msg: "Could not save profile right now. Check your connection and try again.",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <section className="editorial-panel flex flex-wrap items-center justify-between gap-4 border p-5 sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-[2px] bg-[var(--coral-fill)] font-mono text-xl font-semibold text-white">
            {initials || "U"}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-display text-3xl leading-tight text-foreground">
                {profile?.fullName || user?.displayName || "Account"}
              </h2>
              <span className="border border-border bg-secondary/40 px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {roleLabel}
              </span>
            </div>
            <p className="mt-0.5 truncate font-mono text-[13px] text-muted-foreground">
              {profile?.email || user?.email}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onSignOut}
          className="text-muted-foreground hover:text-foreground"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Sign out
        </Button>
      </section>

      {kpis && kpis.length > 0 && <KpiStrip items={kpis} />}

      <div className="grid min-w-0 gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="editorial-panel min-w-0 border p-4 sm:p-6">
          <h2 className="border-b border-border/80 pb-3 font-display text-2xl text-foreground sm:text-[26px]">
            Account Details
          </h2>
          <form onSubmit={(e) => void handleSave(e)} className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2">
            <div className="min-w-0 sm:col-span-2">
              <label htmlFor="acct-name" className={LABEL_CLASS}>
                Full Name *
              </label>
              <input
                id="acct-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center gap-1.5">
                <label htmlFor="acct-email" className="text-[13px] font-medium text-muted-foreground">
                  Email
                </label>
                <InfoTip label="Why email cannot be edited here">
                  Your email is linked to your sign-in provider. Contact campus support to change it.
                </InfoTip>
              </div>
              <input
                id="acct-email"
                type="email"
                disabled
                value={profile?.email || user?.email || ""}
                className={`${INPUT_CLASS} cursor-not-allowed opacity-70 font-mono`}
              />
            </div>

            <div>
              <label htmlFor="acct-phone" className={LABEL_CLASS}>
                Phone
              </label>
              <input
                id="acct-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            {feedback && (
              <div
                role={feedback.ok ? "status" : "alert"}
                className={`flex items-center gap-2 border px-3 py-2 text-sm sm:col-span-2 ${
                  feedback.ok
                    ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--success-ink)]"
                    : "border-accent/50 bg-[var(--coral-bg)] text-foreground"
                }`}
              >
                {feedback.ok ? (
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="size-4 shrink-0 text-path-accent" aria-hidden="true" />
                )}
                <span>{feedback.msg}</span>
              </div>
            )}

            <div className="flex justify-end pt-1 sm:col-span-2">
              <Button type="submit" disabled={saving || !isDirty}>
                <Save className="size-4" aria-hidden="true" />
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        </section>

        <aside className="flex min-w-0 flex-col gap-4">
          <section className="editorial-panel border p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-path-accent" aria-hidden="true" />
              <h3 className="text-[15px] font-semibold text-foreground">Access</h3>
            </div>
            <dl className="mt-3 grid gap-2 text-sm">
              <div className="flex items-center justify-between gap-2 border border-border/70 bg-background/50 px-3 py-2">
                <dt className="text-muted-foreground">Role</dt>
                <dd className="font-medium text-foreground">{roleLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 border border-border/70 bg-background/50 px-3 py-2">
                <dt className="text-muted-foreground">Email verified</dt>
                <dd className={user?.emailVerified ? "font-medium text-[var(--success-ink)]" : "font-medium text-path-accent"}>
                  {user?.emailVerified ? "Yes" : "Pending"}
                </dd>
              </div>
            </dl>
          </section>
          {extraMeta}
        </aside>
      </div>
    </div>
  )
}
