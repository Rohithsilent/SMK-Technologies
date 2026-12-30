import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth"
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore"
import { auth, BOOTSTRAP_ADMIN_EMAIL, db, googleProvider } from "@/lib/firebase"
import {
  claimPendingDiagnostic,
  PENDING_DIAGNOSTIC_CLAIM_KEY,
  PENDING_DIAGNOSTIC_KEY,
} from "@/lib/diagnosticEngine"
import {
  makeHandle,
  makeLeetCodeVerificationCode,
  makeRandomLeetCodeVerificationCode,
  safeLocalStorageGet,
  safeLocalStorageRemove,
} from "@/lib/firestoreHelpers"
import type { BtechBranch } from "@/lib/lmsContent"
import type { BtechYear } from "@/lib/diagnosticEngine"
import type { UserProfile, UserRole } from "@/types/lms"

export type { UserProfile, UserRole }

interface AuthContextValue {
  user: User | null
  profile: UserProfile | null
  authReady: boolean
  profileLoading: boolean
  authError: string
  isStudent: boolean
  isTpo: boolean
  isMentor: boolean
  isAdmin: boolean
  isBootstrapAdmin: boolean
  setProfileState: (next: UserProfile) => void
  refreshProfile: () => Promise<{ emailVerified: boolean; profileLoaded: boolean }>
  signInWithGoogle: () => Promise<void>
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (fullName: string, email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  resendVerificationEmail: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function mapDocToProfile(firebaseUser: User, data: Record<string, unknown>, resolvedRole: UserRole): UserProfile {
  const defaultLcCode = makeLeetCodeVerificationCode(firebaseUser.uid)
  return {
    uid: firebaseUser.uid,
    fullName: String(data.fullName || firebaseUser.displayName || "SMK Learner"),
    email: String(data.email || firebaseUser.email || ""),
    role: resolvedRole,
    collegeId: String(data.collegeId || ""),
    cohortId: String(data.cohortId || ""),
    inviteCode: String(data.inviteCode || ""),
    handle: String(data.handle || makeHandle(firebaseUser.displayName || "learner", firebaseUser.uid)),
    btechYear: (data.btechYear as BtechYear) || "3rd Year",
    rollNo: String(data.rollNo || ""),
    branch: (data.branch as BtechBranch) || "OTHER",
    phone: String(data.phone || ""),
    leetcodeUsername: String(data.leetcodeUsername || ""),
    leetcodeVerified: Boolean(data.leetcodeVerified),
    leetcodeVerificationCode: String(data.leetcodeVerificationCode || defaultLcCode),
    leetcodeStats: data.leetcodeStats as UserProfile["leetcodeStats"],
    onboardingComplete: Boolean(data.onboardingComplete),
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [profileLoading, setProfileLoading] = useState(false)
  const [authError, setAuthError] = useState("")
  const profileLoadsRef = useRef<Map<string, Promise<UserProfile | null>>>(new Map())
  const pendingSignupNameRef = useRef<string>("")

  const loadUserProfile = useCallback(async (firebaseUser: User): Promise<UserProfile | null> => {
    if (!db) return null
    const existingLoad = profileLoadsRef.current.get(firebaseUser.uid)
    if (existingLoad) return existingLoad

    const task = (async (): Promise<UserProfile | null> => {
      if (!db) return null
      const userRef = doc(db, "users", firebaseUser.uid)
      const snap = await getDoc(userRef)
      const isBootstrap = firebaseUser.email === BOOTSTRAP_ADMIN_EMAIL && firebaseUser.emailVerified

      if (snap.exists()) {
        const data = snap.data() as Record<string, unknown>
        const resolvedRole: UserRole = isBootstrap
          ? "admin"
          : ((data.role as UserRole) || "student")
        if (isBootstrap && data.role !== "admin") {
          await updateDoc(userRef, { role: "admin", updatedAt: serverTimestamp() }).catch(() => {})
        }
        return mapDocToProfile(firebaseUser, data, resolvedRole)
      }

      const defaultLcCode = makeRandomLeetCodeVerificationCode()

      const role: UserRole = isBootstrap ? "admin" : "student"
      const preferredName = pendingSignupNameRef.current || firebaseUser.displayName || "SMK Student"
      pendingSignupNameRef.current = ""
      const handle = makeHandle(preferredName || "learner", firebaseUser.uid)
      const fullName = preferredName.slice(0, 100)
      const email = (firebaseUser.email || "student@smktechvora.edu").slice(0, 160)

      try {
        await setDoc(userRef, {
          uid: firebaseUser.uid,
          fullName,
          email,
          role,
          collegeId: "",
          cohortId: "",
          inviteCode: "",
          handle,
          btechYear: "3rd Year",
          rollNo: "",
          branch: "OTHER",
          phone: "",
          leetcodeUsername: "",
          leetcodeVerified: false,
          leetcodeVerificationCode: defaultLcCode,
          onboardingComplete: isBootstrap,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      } catch (err) {
        // Handle cross-tab or concurrent create race: if the document now exists, read it instead of failing.
        const retrySnap = await getDoc(userRef).catch(() => null)
        if (retrySnap?.exists()) {
          const data = retrySnap.data() as Record<string, unknown>
          const resolvedRole: UserRole = isBootstrap
            ? "admin"
            : ((data.role as UserRole) || "student")
          return mapDocToProfile(firebaseUser, data, resolvedRole)
        }
        throw err
      }

      return {
        uid: firebaseUser.uid,
        fullName,
        email,
        role,
        collegeId: "",
        cohortId: "",
        inviteCode: "",
        handle,
        btechYear: "3rd Year",
        rollNo: "",
        branch: "OTHER",
        phone: "",
        leetcodeUsername: "",
        leetcodeVerified: false,
        leetcodeVerificationCode: defaultLcCode,
        onboardingComplete: isBootstrap,
      }
    })()

    profileLoadsRef.current.set(firebaseUser.uid, task)
    try {
      return await task
    } finally {
      profileLoadsRef.current.delete(firebaseUser.uid)
    }
  }, [])

  useEffect(() => {
    if (!auth || !db) {
      setAuthReady(true)
      return
    }
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null)
        setProfile(null)
        setProfileLoading(false)
        setAuthError("")
        setAuthReady(true)
        return
      }

      setProfileLoading(true)
      setAuthError("")
      setUser(firebaseUser)

      try {
        const activeProfile = await loadUserProfile(firebaseUser)
        setProfile(activeProfile)

        // Carry over signed guest diagnostic claimToken upon sign-in (Admin-SDK server write)
        if (activeProfile?.role === "student" && firebaseUser.emailVerified) {
          const claimToken = safeLocalStorageGet(PENDING_DIAGNOSTIC_CLAIM_KEY)
          if (claimToken) {
            try {
              const idToken = await firebaseUser.getIdToken()
              await claimPendingDiagnostic(claimToken, idToken)
            } catch {
              // Discard expired or rejected claim token so it does not retry forever
            } finally {
              safeLocalStorageRemove(PENDING_DIAGNOSTIC_CLAIM_KEY)
              safeLocalStorageRemove(PENDING_DIAGNOSTIC_KEY)
            }
          } else {
            safeLocalStorageRemove(PENDING_DIAGNOSTIC_KEY)
          }
        }
      } catch (err) {
        console.error("Failed loading user profile:", err)
        setAuthError(err instanceof Error ? err.message : "Failed to load user profile.")
      } finally {
        setProfileLoading(false)
        setAuthReady(true)
      }
    })
    return () => unsub()
  }, [loadUserProfile])

  const refreshProfile = useCallback(async () => {
    if (!auth?.currentUser) {
      return { emailVerified: false, profileLoaded: false }
    }
    setProfileLoading(true)
    setAuthError("")
    try {
      await auth.currentUser.reload().catch(() => {})
      const refreshedUser = auth.currentUser
      if (refreshedUser?.emailVerified) {
        // Force a fresh ID token so Firestore rules and /api/* routes see email_verified=true immediately.
        await refreshedUser.getIdToken(true).catch(() => {})
      }
      setUser(refreshedUser)
      if (refreshedUser) {
        const nextProfile = await loadUserProfile(refreshedUser)
        setProfile(nextProfile)
        return {
          emailVerified: Boolean(refreshedUser.emailVerified),
          profileLoaded: Boolean(nextProfile),
        }
      }
      return { emailVerified: false, profileLoaded: false }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load user profile."
      setAuthError(msg)
      return { emailVerified: Boolean(auth.currentUser?.emailVerified), profileLoaded: false }
    } finally {
      setProfileLoading(false)
    }
  }, [loadUserProfile])

  const setProfileState = useCallback((next: UserProfile) => {
    setProfile(next)
  }, [])

  const signInWithGoogle = useCallback(async () => {
    setAuthError("")
    if (!auth) {
      const msg = "Firebase authentication is not configured yet."
      setAuthError(msg)
      throw new Error(msg)
    }
    setProfileLoading(true)
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      setUser(cred.user)
      const nextProfile = await loadUserProfile(cred.user)
      setProfile(nextProfile)
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not complete Google Sign-In."
      setAuthError(msg)
      throw err
    } finally {
      setProfileLoading(false)
    }
  }, [loadUserProfile])

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError("")
    if (!auth) throw new Error("Firebase authentication is not configured.")
    await signInWithEmailAndPassword(auth, email, password)
  }, [])

  const signUpWithEmail = useCallback(async (fullName: string, email: string, password: string) => {
    setAuthError("")
    if (!auth || !db) throw new Error("Firebase authentication is not configured.")
    pendingSignupNameRef.current = fullName.trim().slice(0, 100)
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(cred.user, { displayName: fullName.trim().slice(0, 100) }).catch(() => {})
    const nextProfile = await loadUserProfile(cred.user)
    setProfile(nextProfile)
    try {
      await sendEmailVerification(cred.user)
    } catch {
      setAuthError("Account created, but verification email could not be sent yet. Use Resend on the verification screen.")
    }
  }, [loadUserProfile])

  const resetPassword = useCallback(async (email: string) => {
    setAuthError("")
    if (!auth) throw new Error("Firebase authentication is not configured.")
    await sendPasswordResetEmail(auth, email)
  }, [])

  const resendVerificationEmail = useCallback(async () => {
    if (!auth?.currentUser) return
    await sendEmailVerification(auth.currentUser)
  }, [])

  const logout = useCallback(async () => {
    setAuthError("")
    if (!auth) return
    await signOut(auth)
  }, [])

  // Strict role flags — zero overlap between student, tpo, mentor, and admin
  const isBootstrapAdmin = Boolean(
    user && user.emailVerified && user.email === BOOTSTRAP_ADMIN_EMAIL,
  )
  const isAdmin = Boolean(
    user && (isBootstrapAdmin || profile?.role === "admin"),
  )
  const isMentor = Boolean(user && profile?.role === "mentor")
  const isTpo = Boolean(user && profile?.role === "tpo")
  const isStudent = Boolean(user && profile?.role === "student")

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      profileLoading,
      authError,
      isStudent,
      isTpo,
      isMentor,
      isAdmin,
      isBootstrapAdmin,
      setProfileState,
      refreshProfile,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      resendVerificationEmail,
      logout,
    }),
    [
      user,
      profile,
      authReady,
      profileLoading,
      authError,
      isStudent,
      isTpo,
      isMentor,
      isAdmin,
      isBootstrapAdmin,
      setProfileState,
      refreshProfile,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      resendVerificationEmail,
      logout,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider")
  return ctx
}
