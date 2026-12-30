import { useEffect, useMemo, useState, type FormEvent } from "react"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react"
import AuthIllustration from "@/components/AuthIllustration"
import SiteFooter from "@/components/SiteFooter"
import SiteHeader from "@/components/SiteHeader"
import { InfoTip, StepStrip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { completeStudentOnboardingForUser } from "@/lib/firestoreHelpers"
import { BTECH_BRANCHES, type BtechBranch } from "@/lib/lmsContent"
import {
  getDefaultRouteForRole,
  getWorkspaceLabelForPath,
  type UserRole,
} from "@/types/lms"

export type AuthPageMode = "register" | "login" | "reset"

interface AuthPageProps {
  mode: AuthPageMode
  pathname: string
  onNavigate: (href: string) => void
}

function formatFirebaseAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err)
  if (msg.includes("auth/invalid-credential") || msg.includes("auth/wrong-password")) {
    return "Incorrect email or password. Try again or reset your password."
  }
  if (msg.includes("auth/user-not-found")) {
    return "No account found for this email. Create a campus account first."
  }
  if (msg.includes("auth/email-already-in-use")) {
    return "An account already exists with this email. Sign in instead."
  }
  if (msg.includes("auth/invalid-email")) {
    return "Please enter a valid email address."
  }
  if (msg.includes("auth/weak-password")) {
    return "Password must be at least 6 characters long."
  }
  if (msg.includes("auth/popup-closed-by-user")) {
    return "Google sign-in popup was closed before completing. Try again when ready."
  }
  if (msg.includes("auth/too-many-requests")) {
    return "Too many attempts. Wait a moment before trying again."
  }
  if (msg.includes("auth/operation-not-allowed")) {
    return "Email/Password sign-in needs to be enabled in Firebase Authentication -> Sign-in method."
  }
  return "Authentication could not be completed. Check your connection and try again."
}

function resolveSafeNextPath(search: string, role?: UserRole): string {
  const raw = new URLSearchParams(search).get("next")?.trim() || ""
  if (
    raw.startsWith("/") &&
    !raw.startsWith("//") &&
    !raw.includes("\\") &&
    !raw.startsWith("/login") &&
    !raw.startsWith("/register") &&
    !raw.startsWith("/forgot-password")
  ) {
    return raw
  }
  return getDefaultRouteForRole(role)
}

const INPUT_CLASS =
  "w-full rounded-[4px] border border-border bg-background/80 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition-colors focus:border-accent"

const LABEL_CLASS = "mb-1.5 block text-sm font-medium text-muted-foreground"

export default function AuthPage({ mode, pathname, onNavigate }: AuthPageProps) {
  const {
    user,
    profile,
    authReady,
    authError,
    setProfileState,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    logout,
  } = useAuth()

  const search = typeof window !== "undefined" ? window.location.search : ""
  const nextQuerySuffix = useMemo(() => {
    const nextVal = new URLSearchParams(search).get("next")?.trim()
    return nextVal ? `?next=${encodeURIComponent(nextVal)}` : ""
  }, [search])

  const destination = useMemo(
    () => resolveSafeNextPath(search, profile?.role),
    [search, profile?.role],
  )
  const destinationLabel = useMemo(() => getWorkspaceLabelForPath(destination), [destination])

  // Step 1 credentials state
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  // Step 2 campus onboarding state
  const [rollNo, setRollNo] = useState("")
  const [branch, setBranch] = useState<BtechBranch>("CSE")
  const [btechYear, setBtechYear] = useState<"2nd Year" | "3rd Year" | "Final Year">("3rd Year")
  const [phone, setPhone] = useState("")
  const [leetcodeUsername, setLeetcodeUsername] = useState("")
  const [inviteCode, setInviteCode] = useState("")

  const [busy, setBusy] = useState(false)
  const [pendingRedirect, setPendingRedirect] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Reset form messages when switching between /register, /login, /forgot-password
  useEffect(() => {
    setErrorMsg(null)
    setSuccessMsg(null)
    setPendingRedirect(false)
  }, [mode, pathname])

  // Wait for AuthContext to load the user's actual Firestore role before redirecting after login.
  useEffect(() => {
    if (!pendingRedirect || !authReady || !user || !profile) return
    setPendingRedirect(false)
    onNavigate(resolveSafeNextPath(search, profile.role))
  }, [pendingRedirect, authReady, user, profile, search, onNavigate])

  // Sync Step 2 fields when profile loads
  useEffect(() => {
    if (!profile) return
    setFullName((prev) => prev || profile.fullName)
    setRollNo(profile.rollNo || "")
    setBranch(profile.branch || "CSE")
    setBtechYear(profile.btechYear || "3rd Year")
    setPhone(profile.phone || "")
    setLeetcodeUsername(profile.leetcodeUsername || "")
    setInviteCode(profile.inviteCode || "")
  }, [profile])

  const needsOnboarding = Boolean(user && profile && !profile.onboardingComplete)
  const onCampusProfileStep = mode === "register" && needsOnboarding
  const alreadySignedInView = Boolean(user && !onCampusProfileStep)

  const handleGoogleAuth = async () => {
    setBusy(true)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      await signInWithGoogle()
      if (mode === "login") {
        setPendingRedirect(true)
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err))
    } finally {
      setBusy(false)
    }
  }

  const handleCredentialsSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      if (mode === "login") {
        await signInWithEmail(email.trim(), password)
        setPendingRedirect(true)
      } else if (mode === "register") {
        if (!fullName.trim()) {
          setErrorMsg("Enter your full name to create your campus profile.")
          setBusy(false)
          return
        }
        await signUpWithEmail(fullName.trim(), email.trim(), password)
        setSuccessMsg("Account created. Complete your B.Tech campus profile below or skip for now.")
      } else {
        await resetPassword(email.trim())
        setSuccessMsg("Password reset link sent. Check your inbox and spam folder.")
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err))
    } finally {
      setBusy(false)
    }
  }

  const handleOnboardingSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!fullName.trim() || !rollNo.trim()) {
      setErrorMsg("Full name and University Roll Number are required for campus reporting.")
      return
    }
    setBusy(true)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      if (!user || !profile) {
        setErrorMsg("Sign in first to save your campus profile.")
        return
      }
      const res = await completeStudentOnboardingForUser(user.uid, profile, {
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
        if (res.nextProfile) setProfileState(res.nextProfile)
        onNavigate(destination)
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save campus profile.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      <SiteHeader mode="app" activePath={pathname} onNavigate={onNavigate} />

      <main className="relative flex flex-1 items-center pt-22 pb-12 sm:pt-28 sm:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-16 h-80 bg-[radial-gradient(ellipse_at_top_right,rgba(250,64,40,0.09),transparent_60%)]"
        />

        <div className="relative mx-auto grid w-full max-w-6xl min-w-0 gap-8 px-4 sm:gap-10 sm:px-8 lg:grid-cols-[1.08fr_0.96fr] lg:items-center lg:gap-12 lg:px-10">
          {/* Left Visual Summary Panel */}
          <section className="flex min-w-0 flex-col gap-5">
            <div>
              <h1 className="font-display text-4xl leading-[1.02] tracking-tight text-foreground sm:text-5xl">
                {mode === "register" ? (
                  <>
                    Join your <em className="hero-em not-italic">cohort</em>
                  </>
                ) : mode === "reset" ? (
                  <>
                    Reset <em className="hero-em not-italic">password</em>
                  </>
                ) : (
                  <>
                    Sign in to <em className="hero-em not-italic">SMK TechVora</em>
                  </>
                )}
              </h1>
            </div>

            <AuthIllustration mode={mode} />

            {mode === "register" && (
              <StepStrip
                activeIndex={onCampusProfileStep ? 1 : user ? 2 : 0}
                steps={[
                  { label: "Account" },
                  { label: "Cohort" },
                  { label: "Portal" },
                ]}
              />
            )}

            {/* Role access visual chips + InfoTip */}
            <div className="flex flex-wrap items-center gap-2 border border-border/80 bg-secondary/35 p-3.5 text-sm">
              <ShieldCheck className="size-4 shrink-0 text-path-accent" aria-hidden="true" />
              <span className="font-medium text-foreground">Roles:</span>
              {["Student", "TPO", "Mentor"].map((role) => (
                <span
                  key={role}
                  className="border border-border bg-background px-2 py-0.5 text-[13px] text-muted-foreground"
                >
                  {role}
                </span>
              ))}
              <InfoTip label="Role permissions">
                New accounts start as Student. College TPOs and Mentors are promoted by an admin or mentor after email verification.
              </InfoTip>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <button
                type="button"
                onClick={() => onNavigate("/")}
                className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-path-accent cursor-pointer"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Back to SMK Home
              </button>
              <span className="text-border">|</span>
              <button
                type="button"
                onClick={() => onNavigate("/diagnostic")}
                className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-path-accent cursor-pointer"
              >
                <Sparkles className="size-3.5 text-path-accent" aria-hidden="true" />
                Take Adaptive Diagnostic first
              </button>
            </div>
          </section>

          {/* Right Architectural Auth Card */}
          <section className="editorial-panel min-w-0 border p-4 sm:p-8" aria-label="Authentication form">
            {/* Mode Switcher */}
            {!onCampusProfileStep && mode !== "reset" && (
              <div className="mb-6 grid grid-cols-2 border border-border bg-secondary/40 p-1 text-sm font-medium">
                <button
                  type="button"
                  onClick={() => onNavigate(`/register${nextQuerySuffix}`)}
                  className={`rounded-[2px] py-2.5 transition-colors cursor-pointer ${mode === "register"
                    ? "bg-[var(--coral-fill)] text-white"
                    : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(`/login${nextQuerySuffix}`)}
                  className={`rounded-[2px] py-2.5 transition-colors cursor-pointer ${mode === "login"
                    ? "bg-[var(--coral-fill)] text-white"
                    : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  Sign In
                </button>
              </div>
            )}

            {authError && (
              <div className="mb-4 flex items-start gap-2.5 border border-[#FA4028]/45 bg-[var(--coral-bg)] p-3 text-sm text-foreground">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-path-accent" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 border border-[#FA4028]/50 bg-[var(--coral-bg)] p-3 text-sm text-foreground"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-path-accent" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-foreground"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--success-ink)]" aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
            )}

            {!authReady ? (
              <div className="py-10 text-center font-mono text-sm text-muted-foreground">
                Checking session...
              </div>
            ) : onCampusProfileStep ? (
              /* Step 2: B.Tech Campus Profile */
              <form onSubmit={(e) => void handleOnboardingSubmit(e)} className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
                      Campus profile
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {profile?.email || user?.email}
                    </p>
                  </div>
                  <InfoTip label="Why Roll Number & Batch Code" align="right">
                    Used by your TPO to match attendance and verified OA results for semester NAAC/NBA reports.
                  </InfoTip>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="reg-profile-name" className={LABEL_CLASS}>
                      Student Full Name *
                    </label>
                    <input
                      id="reg-profile-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ananya Reddy"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-rollno" className={LABEL_CLASS}>
                      University Roll Number *
                    </label>
                    <input
                      id="reg-rollno"
                      type="text"
                      required
                      value={rollNo}
                      onChange={(e) => setRollNo(e.target.value)}
                      placeholder="e.g. 22R01A0512"
                      className={`${INPUT_CLASS} font-mono uppercase`}
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-branch" className={LABEL_CLASS}>
                      Engineering Branch *
                    </label>
                    <select
                      id="reg-branch"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value as BtechBranch)}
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
                    <label htmlFor="reg-year" className={LABEL_CLASS}>
                      Academic Year *
                    </label>
                    <select
                      id="reg-year"
                      value={btechYear}
                      onChange={(e) => setBtechYear(e.target.value as "2nd Year" | "3rd Year" | "Final Year")}
                      className={INPUT_CLASS}
                    >
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="Final Year">Final Year</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="reg-phone" className={LABEL_CLASS}>
                      Mobile / WhatsApp (Optional)
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-leetcode" className={LABEL_CLASS}>
                      LeetCode Username (Optional)
                    </label>
                    <input
                      id="reg-leetcode"
                      type="text"
                      value={leetcodeUsername}
                      onChange={(e) => setLeetcodeUsername(e.target.value)}
                      placeholder="e.g. ananya_codes"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-invite" className={LABEL_CLASS}>
                      Batch Invite Code (Optional)
                    </label>
                    <input
                      id="reg-invite"
                      type="text"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      placeholder="e.g. SMK-CSE-2026"
                      className={`${INPUT_CLASS} font-mono uppercase`}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(destination)}
                    className="rounded-[4px] border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-accent hover:text-foreground cursor-pointer"
                  >
                    Skip for now
                  </button>
                  <Button type="submit" disabled={busy} className="w-full cursor-pointer sm:w-auto">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    {busy ? "Saving Profile..." : `Save & Open ${destinationLabel}`}
                  </Button>
                </div>
              </form>
            ) : alreadySignedInView ? (
              /* Already signed-in session state */
              <div className="space-y-5">
                <div className="border-b border-border pb-3">
                  <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
                    {profile?.fullName || user?.displayName || "SMK Member"}
                  </h2>
                  <p className="mt-1 font-mono text-sm text-muted-foreground">
                    {profile?.email || user?.email}
                    {profile?.role ? ` · ${profile.role}` : ""}
                  </p>
                </div>

                {profile && !profile.onboardingComplete && (
                  <div className="border border-[#FA4028]/40 bg-[var(--coral-bg)] p-3 text-sm text-foreground">
                    Campus profile incomplete.
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  <Button
                    type="button"
                    onClick={() => onNavigate(destination)}
                    className="w-full cursor-pointer"
                  >
                    Continue to {destinationLabel}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>

                  {profile && !profile.onboardingComplete && (
                    <Button
                      type="button"
                      variant="glass"
                      onClick={() => onNavigate(`/register${nextQuerySuffix}`)}
                      className="w-full cursor-pointer"
                    >
                      <GraduationCap className="size-4" aria-hidden="true" />
                      Complete B.Tech Campus Profile
                    </Button>
                  )}

                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[4px] border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-accent hover:text-foreground cursor-pointer"
                  >
                    <LogOut className="size-3.5" aria-hidden="true" />
                    Sign out and switch account
                  </button>
                </div>
              </div>
            ) : (
              /* Step 1: Account Sign Up / Sign In / Password Reset */
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-[28px] sm:text-3xl text-foreground">
                    {mode === "register"
                      ? "Create your campus account"
                      : mode === "reset"
                        ? "Send password reset email"
                        : "Welcome back"}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {mode === "register"
                      ? "Start with Google Workspace or your college email. Next you'll add your Roll Number and Batch Code."
                      : mode === "reset"
                        ? "We will email you a link to choose a new password."
                        : "Sign in with Google Workspace or your registered email and password."}
                  </p>
                </div>

                {mode !== "reset" && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void handleGoogleAuth()}
                      className="w-full bg-background/60 hover:bg-secondary/60 hover:text-foreground cursor-pointer"
                    >
                      <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      Continue with Google Workspace
                    </Button>

                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <span className="h-px flex-1 bg-border" />
                      or use college email
                      <span className="h-px flex-1 bg-border" />
                    </div>
                  </>
                )}

                <form onSubmit={(e) => void handleCredentialsSubmit(e)} className="space-y-4">
                  {mode === "register" && (
                    <div>
                      <label htmlFor="auth-fullname" className={LABEL_CLASS}>
                        Full Name *
                      </label>
                      <input
                        id="auth-fullname"
                        type="text"
                        required
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Ananya Reddy"
                        className={INPUT_CLASS}
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className={LABEL_CLASS}>
                      Email Address *
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@college.edu.in"
                      className={INPUT_CLASS}
                    />
                  </div>

                  {mode !== "reset" && (
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label
                          htmlFor="auth-password"
                          className="text-sm font-medium text-muted-foreground"
                        >
                          Password *
                        </label>
                        {mode === "login" && (
                          <button
                            type="button"
                            onClick={() => onNavigate(`/forgot-password${nextQuerySuffix}`)}
                            className="min-h-10 px-1 py-2 font-mono text-[13px] text-path-accent hover:underline cursor-pointer sm:min-h-0 sm:py-0"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="auth-password"
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={6}
                          autoComplete={mode === "register" ? "new-password" : "current-password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          className={`${INPUT_CLASS} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="size-4" aria-hidden="true" />
                          ) : (
                            <Eye className="size-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <Button type="submit" variant="glass" disabled={busy} className="w-full cursor-pointer">
                    {mode === "register" ? (
                      <UserPlus className="size-4" aria-hidden="true" />
                    ) : (
                      <KeyRound className="size-4" aria-hidden="true" />
                    )}
                    {busy
                      ? "Processing..."
                      : mode === "register"
                        ? "Create Student Account & Continue"
                        : mode === "reset"
                          ? "Send Reset Link"
                          : "Sign In with Email"}
                  </Button>

                  {mode === "reset" && (
                    <button
                      type="button"
                      onClick={() => onNavigate(`/login${nextQuerySuffix}`)}
                      className="w-full text-center text-sm text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
                    >
                      Back to sign in
                    </button>
                  )}
                </form>

                <p className="flex items-start gap-2 border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-path-accent" aria-hidden="true" />
                  <span>
                    Email verification required for TPO/Mentor roles.
                  </span>
                </p>
              </div>
            )}
          </section>
        </div>
      </main>

      <SiteFooter mode="app" onNavigate={onNavigate} />
    </div>
  )
}
