import { useEffect, useRef, useState, type FormEvent } from "react"
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, X } from "lucide-react"
import { InfoTip, StepStrip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { useFocusTrap } from "@/hooks/useMotion"
import { BTECH_BRANCHES, type BtechBranch } from "@/lib/lmsContent"

interface OnboardingModalProps {
  open: boolean
  onClose: () => void
  onSubmitOnboarding: (payload: {
    fullName: string
    rollNo: string
    branch: BtechBranch
    btechYear: "2nd Year" | "3rd Year" | "Final Year"
    phone: string
    leetcodeUsername: string
    inviteCode: string
  }) => Promise<{ ok: boolean; message: string }>
}

const INPUT_CLASS =
  "w-full rounded-[4px] border border-border bg-background/80 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition-colors focus:border-accent focus-visible:ring-2 focus-visible:ring-accent"

const LABEL_CLASS = "mb-1.5 block text-sm font-medium text-muted-foreground"

export function OnboardingModal({ open, onClose, onSubmitOnboarding }: OnboardingModalProps) {
  const { profile } = useAuth()
  const [step, setStep] = useState<0 | 1>(0)
  const [fullName, setFullName] = useState(profile?.fullName ?? "")
  const [rollNo, setRollNo] = useState(profile?.rollNo ?? "")
  const [branch, setBranch] = useState<BtechBranch>(profile?.branch ?? "CSE")
  const [btechYear, setBtechYear] = useState<"2nd Year" | "3rd Year" | "Final Year">(
    profile?.btechYear ?? "3rd Year",
  )
  const [phone, setPhone] = useState(profile?.phone ?? "")
  const [leetcodeUsername, setLeetcodeUsername] = useState(profile?.leetcodeUsername ?? "")
  const [inviteCode, setInviteCode] = useState(profile?.inviteCode ?? "")
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const phoneInputRef = useRef<HTMLInputElement>(null)

  const active = Boolean(open && profile)
  const isDirty = Boolean(
    profile &&
      (fullName !== profile.fullName ||
        rollNo !== (profile.rollNo ?? "") ||
        branch !== (profile.branch ?? "CSE") ||
        btechYear !== profile.btechYear ||
        phone !== (profile.phone ?? "") ||
        leetcodeUsername !== (profile.leetcodeUsername ?? "") ||
        inviteCode !== (profile.inviteCode ?? "")),
  )

  function requestClose() {
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true)
      return
    }
    setConfirmDiscard(false)
    onClose()
  }

  useFocusTrap(active, dialogRef, requestClose)

  useEffect(() => {
    if (!profile) return
    setStep(0)
    setFullName(profile.fullName)
    setRollNo(profile.rollNo ?? "")
    setBranch(profile.branch ?? "CSE")
    setBtechYear(profile.btechYear)
    setPhone(profile.phone ?? "")
    setLeetcodeUsername(profile.leetcodeUsername ?? "")
    setInviteCode(profile.inviteCode ?? "")
    setErrorMsg(null)
    setConfirmDiscard(false)
  }, [profile, open])

  useEffect(() => {
    if (!active) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [active])

  useEffect(() => {
    if (!active || step !== 1) return
    const frameId = window.requestAnimationFrame(() => {
      phoneInputRef.current?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frameId)
  }, [active, step])

  if (!active || !profile) return null

  const validateRequired = () => {
    if (!fullName.trim() || !rollNo.trim()) {
      setErrorMsg("Full name and University Roll Number are required for campus reporting.")
      return false
    }
    setErrorMsg(null)
    return true
  }

  const handleNext = () => {
    if (validateRequired()) {
      setConfirmDiscard(false)
      setStep(1)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (step === 0) {
      handleNext()
      return
    }
    if (!validateRequired()) {
      setStep(0)
      return
    }
    setBusy(true)
    setErrorMsg(null)
    setConfirmDiscard(false)
    try {
      const res = await onSubmitOnboarding({
        fullName: fullName.trim(),
        rollNo: rollNo.trim().toUpperCase(),
        branch,
        btechYear,
        phone: phone.trim(),
        leetcodeUsername: leetcodeUsername.trim(),
        inviteCode: inviteCode.trim().toUpperCase(),
      })
      if (!res.ok) {
        setErrorMsg(res.message)
      } else {
        onClose()
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save campus onboarding details.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--modal-scrim)] p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smk-onboarding-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose()
      }}
    >
      <div
        ref={dialogRef}
        className="editorial-panel flex max-h-[92svh] w-full max-w-lg flex-col overflow-hidden rounded-t-[8px] border sm:rounded-none"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <h2 id="smk-onboarding-title" className="truncate font-display text-[26px] leading-tight text-foreground sm:text-3xl">
              Campus profile
            </h2>
            <InfoTip label="Why we ask for Roll No & Batch Code">
              Your TPO matches your Roll Number, attendance, and OA scores for semester NAAC/NBA reports.
            </InfoTip>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close onboarding dialog"
            className="flex size-10 shrink-0 items-center justify-center rounded-[4px] border border-border text-muted-foreground transition-colors hover:border-accent hover:text-foreground cursor-pointer"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <StepStrip
            steps={[{ label: "Cohort Details" }, { label: "Profile & Invite" }]}
            activeIndex={step}
          />

          {confirmDiscard && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 border border-accent/50 bg-[var(--coral-bg)] p-3 text-sm text-foreground"
            >
              <span>Discard unsaved profile changes?</span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setConfirmDiscard(false)}
                >
                  Keep editing
                </Button>
                <Button type="button" variant="accent" size="xs" onClick={onClose}>
                  Discard
                </Button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 border border-accent/50 bg-[var(--coral-bg)] p-3 text-sm text-foreground"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-path-accent" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 0 ? (
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="min-w-0 sm:col-span-2">
                <label htmlFor="onb-fullname" className={LABEL_CLASS}>
                  Student Full Name *
                </label>
                <input
                  id="onb-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value)
                    setConfirmDiscard(false)
                  }}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="min-w-0 sm:col-span-2">
                <label htmlFor="onb-rollno" className={LABEL_CLASS}>
                  University Roll Number *
                </label>
                <input
                  id="onb-rollno"
                  type="text"
                  required
                  value={rollNo}
                  onChange={(e) => {
                    setRollNo(e.target.value)
                    setConfirmDiscard(false)
                  }}
                  placeholder="e.g. 22R01A0512"
                  className={`${INPUT_CLASS} font-mono uppercase`}
                />
              </div>

              <div>
                <label htmlFor="onb-branch" className={LABEL_CLASS}>
                  Engineering Branch *
                </label>
                <select
                  id="onb-branch"
                  aria-required="true"
                  value={branch}
                  onChange={(e) => {
                    setBranch(e.target.value as BtechBranch)
                    setConfirmDiscard(false)
                  }}
                  className={INPUT_CLASS}
                >
                  {BTECH_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="onb-year" className={LABEL_CLASS}>
                  Academic Year *
                </label>
                <select
                  id="onb-year"
                  aria-required="true"
                  value={btechYear}
                  onChange={(e) => {
                    setBtechYear(e.target.value as "2nd Year" | "3rd Year" | "Final Year")
                    setConfirmDiscard(false)
                  }}
                  className={INPUT_CLASS}
                >
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="Final Year">Final Year</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="onb-phone" className={LABEL_CLASS}>
                  Mobile / WhatsApp (Optional)
                </label>
                <input
                  ref={phoneInputRef}
                  id="onb-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value)
                    setConfirmDiscard(false)
                  }}
                  placeholder="+91 98XXXXXXXX"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5">
                  <label htmlFor="onb-leetcode" className="text-sm font-medium text-muted-foreground">
                    LeetCode Username
                  </label>
                  <InfoTip label="How LeetCode verification works" align="right">
                    Add your handle now; verify ownership later inside the portal by pasting your code into your LeetCode bio.
                  </InfoTip>
                </div>
                <input
                  id="onb-leetcode"
                  type="text"
                  value={leetcodeUsername}
                  onChange={(e) => {
                    setLeetcodeUsername(e.target.value)
                    setConfirmDiscard(false)
                  }}
                  placeholder="e.g. ananya_codes"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div className="min-w-0 sm:col-span-2">
                <label htmlFor="onb-invite" className={LABEL_CLASS}>
                  College Batch Invite Code (Optional)
                </label>
                <input
                  id="onb-invite"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => {
                    setInviteCode(e.target.value)
                    setConfirmDiscard(false)
                  }}
                  placeholder="e.g. SMK-CSE-2026"
                  className={`${INPUT_CLASS} font-mono uppercase`}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
            <div>
              {step === 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setErrorMsg(null)
                    setStep(0)
                  }}
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Back
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={requestClose}
                className="text-muted-foreground hover:text-foreground"
              >
                Skip
              </Button>
              {step === 0 ? (
                <Button key="onb-continue" type="button" size="sm" onClick={handleNext}>
                  Continue
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button key="onb-submit" type="submit" disabled={busy} size="sm">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  {busy ? "Saving Profile..." : "Save & Enter Campus LMS"}
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
