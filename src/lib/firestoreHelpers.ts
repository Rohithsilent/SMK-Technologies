import { doc, serverTimestamp, setDoc, updateDoc, type UpdateData, type DocumentData } from "firebase/firestore"
import { auth, db, getAuthIdToken } from "@/lib/firebase"
import { PENDING_DIAGNOSTIC_KEY, type BtechYear, type DiagnosticResult } from "@/lib/diagnosticEngine"
import type { BtechBranch, ProgramSlug } from "@/lib/lmsContent"
import type { PersistedMastery, UserProfile } from "@/types/lms"

export function makeHandle(displayName: string, uid: string): string {
  const base = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24)
  const suffix = uid.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6) || "smk"
  return `${base || "learner"}-${suffix}`
}

export function makeDocId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 10)
      : Math.random().toString(36).slice(2, 12)
  return `${prefix}-${Date.now().toString(36)}-${rand}`
}

export function makeLeetCodeVerificationCode(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6) || "1042AB"
  return `SMK-${clean}`
}

export function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export function safeHttpUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim())
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

export function safeLocalStorageSet(key: string, value: string): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage unavailable or quota exceeded
  }
}

export function safeLocalStorageGet(key: string): string | null {
  if (typeof window === "undefined") return null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function safeLocalStorageRemove(key: string): void {
  if (typeof window === "undefined") return
  try {
    localStorage.removeItem(key)
  } catch {
    // ignore
  }
}

export const SESSION_MASTERY_KEY = "smk_session_verified_topics_v1"

export function loadSessionMastery(): PersistedMastery[] {
  const raw = safeLocalStorageGet(SESSION_MASTERY_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is PersistedMastery =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as PersistedMastery).topicId === "string" &&
        typeof (item as PersistedMastery).programSlug === "string" &&
        (item as PersistedMastery).status === "verified",
    )
  } catch {
    return []
  }
}

export function persistSessionMastery(items: PersistedMastery[]): void {
  safeLocalStorageSet(SESSION_MASTERY_KEY, JSON.stringify(items))
}

export async function submitCampusEnquiry(payload: {
  name: string
  email: string
  interest: string
  batchYear: string
  note: string
  companyWebsite?: string
}): Promise<{ persisted: boolean; error?: string }> {
  try {
    const res = await fetch("/api/enquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: payload.name.trim().slice(0, 100),
        email: payload.email.trim().slice(0, 160),
        interest: payload.interest.trim().slice(0, 120),
        batchYear: payload.batchYear.trim().slice(0, 40),
        note: payload.note.trim().slice(0, 2000),
        companyWebsite: payload.companyWebsite ?? "",
      }),
    })
    const contentType = res.headers.get("content-type") || ""
    const data = contentType.includes("application/json")
      ? ((await res.json()) as { ok?: boolean; persisted?: boolean; error?: string })
      : null
    if (!res.ok) {
      return { persisted: false, error: data?.error || "Could not send enquiry right now." }
    }
    return { persisted: Boolean(data?.persisted) }
  } catch {
    return { persisted: false }
  }
}

export async function saveDiagnosticAttemptIfAuthed(result: DiagnosticResult): Promise<boolean> {
  safeLocalStorageSet(PENDING_DIAGNOSTIC_KEY, JSON.stringify(result))
  const currentUser = auth?.currentUser
  if (!db || !currentUser || !currentUser.emailVerified) return false
  try {
    const id = makeDocId("diag")
    await setDoc(doc(db, "diagnostic_attempts", id), {
      userId: currentUser.uid,
      btechYear: result.btechYear,
      targetTier: result.targetTier.slice(0, 80),
      overallScore: result.overallScore,
      problemSolving: result.axes.problemSolving,
      complexityIntuition: result.axes.complexityIntuition,
      implementationSpeed: result.axes.implementationSpeed,
      stackReadiness: result.axes.stackReadiness,
      recommendedSlug: result.recommendedSlug,
      recommendedStageId: result.recommendedStageId.slice(0, 40),
      createdAt: serverTimestamp(),
    })
    safeLocalStorageRemove(PENDING_DIAGNOSTIC_KEY)
    return true
  } catch {
    return false
  }
}

export async function verifyRoadmapTopicForUser(payload: {
  uid: string
  collegeId?: string
  programSlug: ProgramSlug
  topicId: string
  topicTitle: string
}): Promise<void> {
  if (!db) throw new Error("Database is not configured.")
  const masteryId = `${payload.uid}_${payload.topicId}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120)
  await setDoc(doc(db, "topic_mastery", masteryId), {
    userId: payload.uid,
    collegeId: (payload.collegeId || "").slice(0, 128),
    programSlug: payload.programSlug,
    topicId: payload.topicId,
    topicTitle: payload.topicTitle.slice(0, 140),
    status: "verified",
    verifiedAt: serverTimestamp(),
  })
}

export async function redeemCohortInviteViaApi(inviteCode: string): Promise<{
  ok: boolean
  message: string
  collegeId?: string
  cohortId?: string
  inviteCode?: string
  btechYear?: BtechYear
}> {
  const cleanCode = inviteCode.trim().toUpperCase()
  if (!/^[A-Z0-9-]{4,32}$/.test(cleanCode)) {
    return { ok: false, message: "Enter a valid invite code (e.g. SMK-CSE-2026)." }
  }
  const callRedeem = async (token: string) => {
    const res = await fetch("/api/cohorts/redeem", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ inviteCode: cleanCode }),
    })
    const contentType = res.headers.get("content-type") || ""
    const data = contentType.includes("application/json")
      ? ((await res.json()) as {
          ok?: boolean
          error?: string
          code?: string
          message?: string
          collegeId?: string
          cohortId?: string
          inviteCode?: string
          btechYear?: BtechYear
        })
      : null
    return { res, data }
  }

  let forceRefresh = false
  if (auth?.currentUser && !auth.currentUser.emailVerified) {
    // Handle users who clicked the verification link in another tab without refreshing.
    await auth.currentUser.reload().catch(() => {})
    forceRefresh = Boolean(auth.currentUser.emailVerified)
  }

  const token = await getAuthIdToken(forceRefresh)
  if (!token) {
    return { ok: false, message: "Sign in required to join a campus cohort." }
  }
  try {
    let { res, data } = await callRedeem(token)
    if (res.status === 403 && data?.code === "email_not_verified" && auth?.currentUser) {
      await auth.currentUser.reload().catch(() => {})
      const freshToken = await getAuthIdToken(true)
      if (freshToken) {
        ;({ res, data } = await callRedeem(freshToken))
      }
    }
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        message: data?.error || "Could not redeem cohort invite code right now.",
      }
    }
    return {
      ok: true,
      message: data.message || "Cohort linked.",
      collegeId: data.collegeId,
      cohortId: data.cohortId,
      inviteCode: data.inviteCode,
      btechYear: data.btechYear,
    }
  } catch {
    return { ok: false, message: "Network error while redeeming invite code." }
  }
}

export async function completeStudentOnboardingForUser(
  uid: string,
  profile: UserProfile,
  payload: {
    fullName: string
    rollNo: string
    branch: BtechBranch
    btechYear: BtechYear
    phone: string
    leetcodeUsername: string
    inviteCode: string
  },
): Promise<{ ok: boolean; message: string; nextProfile?: UserProfile }> {
  if (!db) {
    return { ok: false, message: "Firebase is not configured yet." }
  }

  let collegeId = profile.collegeId
  let cohortId = profile.cohortId
  let inviteCode = profile.inviteCode
  let btechYear = payload.btechYear

  const cleanCode = payload.inviteCode.trim().toUpperCase()
  if (cleanCode && cleanCode !== profile.inviteCode) {
    const redeem = await redeemCohortInviteViaApi(cleanCode)
    if (!redeem.ok) {
      return { ok: false, message: redeem.message }
    }
    collegeId = redeem.collegeId ?? collegeId
    cohortId = redeem.cohortId ?? cohortId
    inviteCode = redeem.inviteCode ?? cleanCode
    btechYear = redeem.btechYear ?? btechYear
  }

  const cleanHandleInput = payload.leetcodeUsername.trim().slice(0, 40)
  const handleChanged = cleanHandleInput !== profile.leetcodeUsername
  const leetcodeVerified = handleChanged ? false : profile.leetcodeVerified

  const updatedFields: Record<string, unknown> = {
    fullName: payload.fullName.trim().slice(0, 100),
    rollNo: payload.rollNo.trim().slice(0, 40),
    branch: payload.branch,
    btechYear,
    phone: payload.phone.trim().slice(0, 24),
    leetcodeUsername: cleanHandleInput,
    onboardingComplete: true,
    updatedAt: serverTimestamp(),
  }
  if (handleChanged) {
    updatedFields.leetcodeVerified = false
  }

  await updateDoc(doc(db, "users", uid), updatedFields as UpdateData<DocumentData>)

  return {
    ok: true,
    message: "Campus profile updated.",
    nextProfile: {
      ...profile,
      fullName: String(updatedFields.fullName),
      rollNo: String(updatedFields.rollNo),
      branch: payload.branch,
      btechYear,
      phone: String(updatedFields.phone),
      leetcodeUsername: cleanHandleInput,
      leetcodeVerified,
      collegeId,
      cohortId,
      inviteCode,
      onboardingComplete: true,
    },
  }
}
