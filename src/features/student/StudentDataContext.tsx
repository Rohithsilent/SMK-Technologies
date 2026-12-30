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
  collection,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  doc,
  where,
} from "firebase/firestore"
import { useAuth } from "@/context/AuthContext"
import { db, getAuthIdToken } from "@/lib/firebase"
import {
  completeStudentOnboardingForUser,
  makeDocId,
  makeLeetCodeVerificationCode,
  redeemCohortInviteViaApi,
} from "@/lib/firestoreHelpers"
import {
  extractLeetCodeSlug,
  isLessonVisibleToCohort,
  type BatchSessionRecord,
  type BtechBranch,
  type CertificateRecord,
  type LeetCodeAssignmentRecord,
  type LeetCodeCompletionRecord,
  type LeetCodeStats,
  type LeetCodeSyncResponse,
  type LessonProgressRecord,
  type LessonRecord,
  type OaProblemRecord,
  type ProgramSlug,
  type SessionAttendanceRecord,
  type TopicDoubtRecord,
} from "@/lib/lmsContent"
import type { BtechYear } from "@/lib/diagnosticEngine"
import type {
  CohortRecord,
  PersistedDiagnostic,
  PersistedMastery,
  PersistedOaSubmission,
  PersistedProjectSubmission,
} from "@/types/lms"

interface StudentDataContextValue {
  diagnostics: PersistedDiagnostic[]
  masteryRecords: PersistedMastery[]
  verifiedTopicIds: Set<string>
  oaSubmissions: PersistedOaSubmission[]
  projectSubmissions: PersistedProjectSubmission[]
  cohorts: CohortRecord[]
  oaProblems: OaProblemRecord[]
  lessons: LessonRecord[]
  lessonProgress: LessonProgressRecord[]
  completedLessonIds: Set<string>
  leetcodeAssignments: LeetCodeAssignmentRecord[]
  leetcodeCompletions: LeetCodeCompletionRecord[]
  batchSessions: BatchSessionRecord[]
  sessionAttendance: SessionAttendanceRecord[]
  attendancePct: number
  topicDoubts: TopicDoubtRecord[]
  certificates: CertificateRecord[]
  dataError: string
  completeStudentOnboarding: (payload: {
    fullName: string
    rollNo: string
    branch: BtechBranch
    btechYear: BtechYear
    phone: string
    leetcodeUsername: string
    inviteCode: string
  }) => Promise<{ ok: boolean; message: string }>
  redeemInviteCode: (inviteCode: string) => Promise<{ ok: boolean; message: string }>
  verifyLeetCodeHandle: (
    username: string,
  ) => Promise<{ ok: boolean; message: string; result?: LeetCodeSyncResponse }>
  syncLeetCodeProgress: () => Promise<{
    ok: boolean
    message: string
    matchedCount: number
    result?: LeetCodeSyncResponse
  }>
  completeLeetCodeViaSandbox: (assignment: LeetCodeAssignmentRecord) => Promise<void>
  markLessonCompleted: (lessonId: string, programSlug: ProgramSlug) => Promise<void>
  recordOaSubmission: (payload: Omit<PersistedOaSubmission, "id" | "userId">) => Promise<void>
  submitCapstoneProject: (payload: {
    programSlug: "web-development" | "machine-learning"
    title: string
    repoUrl: string
    liveUrl: string
  }) => Promise<void>
  checkInSessionAttendance: (
    sessionId: string,
    code: string,
  ) => Promise<{ ok: boolean; message: string }>
  askTopicDoubt: (payload: {
    programSlug: ProgramSlug
    contextId: string
    contextLabel: string
    question: string
  }) => Promise<void>
}

const StudentDataContext = createContext<StudentDataContextValue | undefined>(undefined)

function getOrCreateDeviceId(): string {
  const key = "smk_device_id"
  try {
    const existing = window.localStorage.getItem(key)
    if (existing && existing.length >= 8) return existing
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
    window.localStorage.setItem(key, generated)
    return generated
  } catch {
    return ""
  }
}

function parseJsonResponse<T>(res: Response): Promise<T | null> {
  const ct = res.headers.get("content-type") || ""
  if (!ct.includes("application/json")) return Promise.resolve(null)
  return res.json().catch(() => null) as Promise<T | null>
}

export function StudentDataProvider({ children }: { children: ReactNode }) {
  const { user, profile, setProfileState } = useAuth()

  const [diagnostics, setDiagnostics] = useState<PersistedDiagnostic[]>([])
  const [masteryRecords, setMasteryRecords] = useState<PersistedMastery[]>([])
  const [oaSubmissions, setOaSubmissions] = useState<PersistedOaSubmission[]>([])
  const [projectSubmissions, setProjectSubmissions] = useState<PersistedProjectSubmission[]>([])
  const [cohorts, setCohorts] = useState<CohortRecord[]>([])
  const [oaProblems, setOaProblems] = useState<OaProblemRecord[]>([])
  const [lessons, setLessons] = useState<LessonRecord[]>([])
  const [lessonProgress, setLessonProgress] = useState<LessonProgressRecord[]>([])
  const [leetcodeAssignments, setLeetCodeAssignments] = useState<LeetCodeAssignmentRecord[]>([])
  const [leetcodeCompletions, setLeetCodeCompletions] = useState<LeetCodeCompletionRecord[]>([])
  const [batchSessions, setBatchSessions] = useState<BatchSessionRecord[]>([])
  const [sessionAttendance, setSessionAttendance] = useState<SessionAttendanceRecord[]>([])
  const [topicDoubts, setTopicDoubts] = useState<TopicDoubtRecord[]>([])
  const [certificates, setCertificates] = useState<CertificateRecord[]>([])
  const [dataError, setDataError] = useState("")
  const [hydrated, setHydrated] = useState(false)

  const lastSyncFingerprintRef = useRef("")

  const triggerServerSummarySync = useCallback(async () => {
    if (!user || !user.emailVerified) return
    const token = await getAuthIdToken()
    if (!token) return
    try {
      await fetch("/api/student/sync-summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: "{}",
      })
    } catch {
      // Non-fatal: next mutation or session load retries sync
    }
  }, [user])

  useEffect(() => {
    if (!user || !db) {
      // Clear every cached array immediately on logout (shared campus PC privacy).
      setDiagnostics([])
      setMasteryRecords([])
      setOaSubmissions([])
      setProjectSubmissions([])
      setCohorts([])
      setOaProblems([])
      setLessons([])
      setLessonProgress([])
      setLeetCodeAssignments([])
      setLeetCodeCompletions([])
      setBatchSessions([])
      setSessionAttendance([])
      setTopicDoubts([])
      setCertificates([])
      setDataError("")
      setHydrated(false)
      lastSyncFingerprintRef.current = ""
      return
    }

    const settled = new Set<string>()
    const requiredKeys = new Set([
      "diagnostics",
      "mastery",
      "oaSubs",
      "projects",
      "lcComp",
      "attendance",
    ])
    const markHydrated = (key: string) => {
      if (!requiredKeys.has(key)) return
      settled.add(key)
      if (settled.size >= requiredKeys.size) {
        setHydrated(true)
      }
    }
    const onListenerError = (key: string, label: string) => (err: unknown) => {
      markHydrated(key)
      setDataError(`Could not load ${label}: ${err instanceof Error ? err.message : String(err)}`)
    }

    const cohortId = profile?.cohortId || ""

    const unsubs = [
      onSnapshot(
        query(collection(db, "diagnostic_attempts"), where("userId", "==", user.uid), limit(50)),
        (snap) => {
          setDiagnostics(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PersistedDiagnostic, "id">) })),
          )
          markHydrated("diagnostics")
        },
        onListenerError("diagnostics", "diagnostics"),
      ),
      onSnapshot(
        query(collection(db, "topic_mastery"), where("userId", "==", user.uid), limit(300)),
        (snap) => {
          setMasteryRecords(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PersistedMastery, "id">) })),
          )
          markHydrated("mastery")
        },
        onListenerError("mastery", "topic mastery"),
      ),
      onSnapshot(
        query(collection(db, "oa_submissions"), where("userId", "==", user.uid), limit(300)),
        (snap) => {
          setOaSubmissions(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PersistedOaSubmission, "id">) })),
          )
          markHydrated("oaSubs")
        },
        onListenerError("oaSubs", "OA submissions"),
      ),
      onSnapshot(
        query(collection(db, "project_submissions"), where("userId", "==", user.uid), limit(50)),
        (snap) => {
          setProjectSubmissions(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PersistedProjectSubmission, "id">),
            })),
          )
          markHydrated("projects")
        },
        onListenerError("projects", "capstone submissions"),
      ),
      onSnapshot(
        query(collection(db, "oa_problems"), where("published", "==", true), limit(150)),
        (snap) => {
          setOaProblems(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OaProblemRecord, "id">) })),
          )
        },
        onListenerError("oaProblems", "OA problems"),
      ),
      onSnapshot(
        query(collection(db, "lessons"), where("published", "==", true), limit(150)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<LessonRecord, "id">),
            }))
            .filter((l) => isLessonVisibleToCohort(l, cohortId))
          list.sort((a, b) => a.orderIndex - b.orderIndex || a.title.localeCompare(b.title))
          setLessons(list)
        },
        onListenerError("lessons", "lessons"),
      ),
      onSnapshot(
        query(collection(db, "lesson_progress"), where("userId", "==", user.uid), limit(200)),
        (snap) => {
          setLessonProgress(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<LessonProgressRecord, "id">),
            })),
          )
        },
        onListenerError("lessonProgress", "lesson progress"),
      ),
      onSnapshot(
        query(
          collection(db, "leetcode_assignments"),
          where("cohortId", "in", cohortId ? ["", "all-cohorts", cohortId] : ["", "all-cohorts"]),
          limit(150),
        ),
        (snap) => {
          setLeetCodeAssignments(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<LeetCodeAssignmentRecord, "id">),
            })),
          )
        },
        onListenerError("lcAssign", "LeetCode assignments"),
      ),
      onSnapshot(
        query(collection(db, "leetcode_completions"), where("userId", "==", user.uid), limit(200)),
        (snap) => {
          setLeetCodeCompletions(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<LeetCodeCompletionRecord, "id">),
            })),
          )
          markHydrated("lcComp")
        },
        onListenerError("lcComp", "LeetCode completions"),
      ),
      onSnapshot(
        query(collection(db, "session_attendance"), where("userId", "==", user.uid), limit(300)),
        (snap) => {
          setSessionAttendance(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<SessionAttendanceRecord, "id">),
            })),
          )
          markHydrated("attendance")
        },
        onListenerError("attendance", "attendance"),
      ),
      onSnapshot(
        query(collection(db, "topic_doubts"), where("userId", "==", user.uid), limit(100)),
        (snap) => {
          setTopicDoubts(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TopicDoubtRecord, "id">) })),
          )
        },
        onListenerError("doubts", "doubts"),
      ),
      onSnapshot(
        query(collection(db, "certificates"), where("userId", "==", user.uid), limit(50)),
        (snap) => {
          setCertificates(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CertificateRecord, "id">) })),
          )
        },
        onListenerError("certs", "certificates"),
      ),
    ]

    if (cohortId) {
      unsubs.push(
        onSnapshot(
          doc(db, "cohorts", cohortId),
          (snap) => {
            if (snap.exists()) {
              setCohorts([{ id: snap.id, ...(snap.data() as Omit<CohortRecord, "id">) }])
            } else {
              setCohorts([])
            }
          },
          onListenerError("cohort", "cohort details"),
        ),
        onSnapshot(
          query(collection(db, "batch_sessions"), where("cohortId", "==", cohortId), limit(100)),
          (snap) => {
            setBatchSessions(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BatchSessionRecord, "id">) })),
            )
          },
          onListenerError("sessions", "batch sessions"),
        ),
      )
    } else {
      setCohorts([])
      setBatchSessions([])
    }

    return () => {
      unsubs.forEach((fn) => fn())
    }
  }, [user, profile?.cohortId])

  const attendancePct = useMemo(() => {
    const relevantSessions = profile?.cohortId
      ? batchSessions.filter((s) => s.cohortId === profile.cohortId)
      : batchSessions
    if (relevantSessions.length === 0) return 0
    const presentIds = new Set(
      sessionAttendance.filter((a) => a.status === "present").map((a) => a.sessionId),
    )
    const presentCount = relevantSessions.filter((s) => presentIds.has(s.id)).length
    return Math.min(100, Math.round((presentCount / relevantSessions.length) * 100))
  }, [batchSessions, sessionAttendance, profile?.cohortId])

  const completedLessonIds = useMemo(
    () => new Set(lessonProgress.map((lp) => lp.lessonId)),
    [lessonProgress],
  )

  const verifiedTopicIds = useMemo(
    () => new Set(masteryRecords.map((m) => m.topicId)),
    [masteryRecords],
  )

  // Hydration-gated server summary sync (eliminates zero-overwrite race condition & client forgery).
  useEffect(() => {
    if (!hydrated || !profile || !user || !user.emailVerified) return
    const passedUnique = new Set(
      oaSubmissions.filter((s) => s.status === "passed").map((s) => s.problemId),
    ).size
    const fingerprint = [
      profile.handle,
      profile.collegeId,
      profile.cohortId,
      diagnostics.length,
      masteryRecords.length,
      passedUnique,
      oaSubmissions.length,
      projectSubmissions.map((p) => `${p.id}:${p.status}`).join(","),
      leetcodeCompletions.length,
      attendancePct,
    ].join("|")
    if (fingerprint === lastSyncFingerprintRef.current) return
    lastSyncFingerprintRef.current = fingerprint

    const timer = window.setTimeout(() => {
      void triggerServerSummarySync()
    }, 600)
    return () => window.clearTimeout(timer)
  }, [
    hydrated,
    user,
    profile,
    diagnostics.length,
    masteryRecords.length,
    oaSubmissions,
    projectSubmissions,
    leetcodeCompletions.length,
    attendancePct,
    triggerServerSummarySync,
  ])

  const redeemInviteCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      if (!user || !profile) {
        return { ok: false, message: "Sign in required to join a campus cohort." }
      }
      const res = await redeemCohortInviteViaApi(rawCode)
      if (!res.ok) return { ok: false, message: res.message }
      setProfileState({
        ...profile,
        collegeId: res.collegeId ?? profile.collegeId,
        cohortId: res.cohortId ?? profile.cohortId,
        inviteCode: res.inviteCode ?? profile.inviteCode,
        btechYear: res.btechYear ?? profile.btechYear,
      })
      void triggerServerSummarySync()
      return { ok: true, message: res.message }
    },
    [user, profile, setProfileState, triggerServerSummarySync],
  )

  const completeStudentOnboarding = useCallback(
    async (payload: {
      fullName: string
      rollNo: string
      branch: BtechBranch
      btechYear: BtechYear
      phone: string
      leetcodeUsername: string
      inviteCode: string
    }): Promise<{ ok: boolean; message: string }> => {
      if (!user || !profile) {
        return { ok: false, message: "Sign in first to save your campus profile." }
      }
      const res = await completeStudentOnboardingForUser(user.uid, profile, payload)
      if (res.ok && res.nextProfile) {
        setProfileState(res.nextProfile)
        void triggerServerSummarySync()
      }
      return { ok: res.ok, message: res.message }
    },
    [user, profile, setProfileState, triggerServerSummarySync],
  )

  const verifyLeetCodeHandle = useCallback(
    async (
      rawUsername: string,
    ): Promise<{ ok: boolean; message: string; result?: LeetCodeSyncResponse }> => {
      const username = rawUsername.trim().slice(0, 40)
      if (!username) return { ok: false, message: "Enter your LeetCode username." }
      if (!user || !profile) {
        return { ok: false, message: "Sign in required to verify LeetCode profile." }
      }
      const token = await getAuthIdToken()
      if (!token) return { ok: false, message: "Session expired. Please sign in again." }

      const assignedSlugs = leetcodeAssignments.map((a) => extractLeetCodeSlug(a.slug)).filter(Boolean)
      const res = await fetch("/api/leetcode", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "verify-handle",
          username,
          assignedSlugs,
        }),
      })
      const payload = await parseJsonResponse<LeetCodeSyncResponse & { error?: string }>(res)
      if (!res.ok || !payload) {
        return { ok: false, message: payload?.error || "Could not verify LeetCode profile." }
      }
      if (!payload.verified) {
        const expectedCode =
          profile.leetcodeVerificationCode || makeLeetCodeVerificationCode(user.uid)
        return {
          ok: false,
          message:
            payload.message ||
            `Verification token ${expectedCode} was not found in leetcode.com/${username}'s About Me bio.`,
          result: payload,
        }
      }

      const nextStats: LeetCodeStats = {
        ...payload.stats,
        lastSyncedAt: payload.lastSyncedAt || new Date().toISOString(),
      }
      setProfileState({
        ...profile,
        leetcodeUsername: payload.username.slice(0, 40),
        leetcodeVerified: true,
        leetcodeStats: nextStats,
      })
      void triggerServerSummarySync()
      return {
        ok: true,
        message:
          payload.message ||
          `Verified LeetCode handle @${payload.username} (${nextStats.total} total solves).`,
        result: payload,
      }
    },
    [user, profile, leetcodeAssignments, setProfileState, triggerServerSummarySync],
  )

  const syncLeetCodeProgress = useCallback(async () => {
    if (!user || !profile) {
      return { ok: false, message: "Sign in required.", matchedCount: 0 }
    }
    if (!profile.leetcodeUsername || !profile.leetcodeVerified) {
      return {
        ok: false,
        message: "Connect and verify your LeetCode handle first before syncing AC submissions.",
        matchedCount: 0,
      }
    }
    const token = await getAuthIdToken()
    if (!token) return { ok: false, message: "Session expired. Please sign in again.", matchedCount: 0 }

    const assignedSlugs = leetcodeAssignments.map((a) => extractLeetCodeSlug(a.slug)).filter(Boolean)
    const res = await fetch("/api/leetcode", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: "sync-progress",
        assignedSlugs,
      }),
    })
    const payload = await parseJsonResponse<
      LeetCodeSyncResponse & { error?: string; retryAfterSec?: number }
    >(res)
    if (!res.ok || !payload) {
      return {
        ok: false,
        message: payload?.error || "LeetCode sync failed.",
        matchedCount: 0,
      }
    }
    const nextStats: LeetCodeStats = {
      ...payload.stats,
      lastSyncedAt: payload.lastSyncedAt || new Date().toISOString(),
    }
    setProfileState({ ...profile, leetcodeStats: nextStats })
    const matchedSlugs = payload.matchedSlugs ?? []
    void triggerServerSummarySync()

    return {
      ok: true,
      message:
        matchedSlugs.length > 0
          ? `Synced ${nextStats.total} solves · ${matchedSlugs.length} assigned problem(s) matched.`
          : `Synced ${nextStats.total} solves · no new assigned matches in last 20 ACs.`,
      matchedCount: matchedSlugs.length,
      result: payload,
    }
  }, [user, profile, leetcodeAssignments, setProfileState, triggerServerSummarySync])

  const completeLeetCodeViaSandbox = useCallback(
    async (assignment: LeetCodeAssignmentRecord) => {
      if (!user || !db) return
      const slug = extractLeetCodeSlug(assignment.slug)
      if (slug.length < 2) {
        throw new Error("Assignment slug is invalid.")
      }
      const compId = `${user.uid}_${assignment.id}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128)
      await setDoc(doc(db, "leetcode_completions", compId), {
        userId: user.uid,
        collegeId: (profile?.collegeId || "").slice(0, 128),
        assignmentId: assignment.id,
        slug,
        verifiedVia: "smk_sandbox",
        leetcodeHandle: (profile?.leetcodeUsername || "").slice(0, 40),
        completedAt: serverTimestamp(),
      })
    },
    [user, profile?.collegeId, profile?.leetcodeUsername],
  )

  const markLessonCompleted = useCallback(
    async (lessonId: string, programSlug: ProgramSlug) => {
      if (!user || !db) return
      const progId = `${user.uid}_${lessonId}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128)
      await setDoc(doc(db, "lesson_progress", progId), {
        userId: user.uid,
        lessonId,
        programSlug,
        completedAt: serverTimestamp(),
      })
    },
    [user],
  )

  const recordOaSubmission = useCallback(
    async (payload: Omit<PersistedOaSubmission, "id" | "userId">) => {
      if (!user || !db) return
      if (!payload.sourceCode.trim() || payload.totalCount < 1) return
      const subId = makeDocId("oasub")
      await setDoc(doc(db, "oa_submissions", subId), {
        assessmentId: payload.assessmentId,
        problemId: payload.problemId,
        userId: user.uid,
        collegeId: (profile?.collegeId || "").slice(0, 128),
        cohortId: (profile?.cohortId || "").slice(0, 128),
        language: payload.language,
        sourceCode: payload.sourceCode.slice(0, 16000),
        passedCount: Math.min(payload.totalCount, Math.max(0, payload.passedCount)),
        totalCount: Math.min(100, Math.max(1, payload.totalCount)),
        runtimeMs: Math.min(60000, Math.max(0, Math.round(payload.runtimeMs))),
        status: payload.status,
        submittedAt: serverTimestamp(),
      })
    },
    [user, profile?.collegeId, profile?.cohortId],
  )

  const submitCapstoneProject = useCallback(
    async (payload: {
      programSlug: "web-development" | "machine-learning"
      title: string
      repoUrl: string
      liveUrl: string
    }) => {
      if (!user || !profile || !db) return
      const projId = makeDocId("proj")
      await setDoc(doc(db, "project_submissions", projId), {
        userId: user.uid,
        studentName: profile.fullName.slice(0, 100),
        studentHandle: profile.handle,
        programSlug: payload.programSlug,
        title: payload.title.trim().slice(0, 120),
        repoUrl: payload.repoUrl.trim().slice(0, 300),
        liveUrl: payload.liveUrl.trim().slice(0, 300),
        status: "pending",
        rubricArchitecture: 0,
        rubricEdgeCases: 0,
        rubricDeployment: 0,
        mentorNotes: "",
        submittedAt: serverTimestamp(),
        reviewedAt: null,
      })
    },
    [user, profile],
  )

  const checkInSessionAttendance = useCallback(
    async (sessionId: string, rawCode: string): Promise<{ ok: boolean; message: string }> => {
      if (!user || !profile) {
        return { ok: false, message: "Sign in required to mark attendance." }
      }
      const cleanCode = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "")
      if (cleanCode.length < 4 || cleanCode.length > 16) {
        return { ok: false, message: "Enter the 4–16 character code shown by your mentor." }
      }
      const token = await getAuthIdToken()
      if (!token) return { ok: false, message: "Session expired. Please sign in again." }
      try {
        const res = await fetch("/api/attendance/check-in", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            sessionId,
            code: cleanCode,
            deviceId: getOrCreateDeviceId(),
          }),
        })
        const data = await parseJsonResponse<{ ok?: boolean; message?: string; error?: string }>(res)
        if (!res.ok || !data?.ok) {
          return { ok: false, message: data?.error || "Could not verify check-in code." }
        }
        void triggerServerSummarySync()
        return { ok: true, message: data.message || "Attendance recorded." }
      } catch {
        return { ok: false, message: "Network error while checking in." }
      }
    },
    [user, profile, triggerServerSummarySync],
  )

  const askTopicDoubt = useCallback(
    async (payload: {
      programSlug: ProgramSlug
      contextId: string
      contextLabel: string
      question: string
    }) => {
      if (!user || !profile || !db) return
      const cleanQuestion = payload.question.trim().slice(0, 2000)
      if (cleanQuestion.length < 5) {
        throw new Error("Write at least 5 characters describing your doubt.")
      }
      const doubtId = makeDocId("doubt")
      await setDoc(doc(db, "topic_doubts", doubtId), {
        userId: user.uid,
        studentName: profile.fullName.slice(0, 100),
        programSlug: payload.programSlug,
        contextId: payload.contextId.slice(0, 128),
        contextLabel: payload.contextLabel.slice(0, 140),
        question: cleanQuestion,
        status: "open",
        mentorReply: "",
        repliedBy: "",
        createdAt: serverTimestamp(),
        repliedAt: null,
      })
    },
    [user, profile],
  )

  const value = useMemo<StudentDataContextValue>(
    () => ({
      diagnostics,
      masteryRecords,
      verifiedTopicIds,
      oaSubmissions,
      projectSubmissions,
      cohorts,
      oaProblems,
      lessons,
      lessonProgress,
      completedLessonIds,
      leetcodeAssignments,
      leetcodeCompletions,
      batchSessions,
      sessionAttendance,
      attendancePct,
      topicDoubts,
      certificates,
      dataError,
      completeStudentOnboarding,
      redeemInviteCode,
      verifyLeetCodeHandle,
      syncLeetCodeProgress,
      completeLeetCodeViaSandbox,
      markLessonCompleted,
      recordOaSubmission,
      submitCapstoneProject,
      checkInSessionAttendance,
      askTopicDoubt,
    }),
    [
      diagnostics,
      masteryRecords,
      verifiedTopicIds,
      oaSubmissions,
      projectSubmissions,
      cohorts,
      oaProblems,
      lessons,
      lessonProgress,
      completedLessonIds,
      leetcodeAssignments,
      leetcodeCompletions,
      batchSessions,
      sessionAttendance,
      attendancePct,
      topicDoubts,
      certificates,
      dataError,
      completeStudentOnboarding,
      redeemInviteCode,
      verifyLeetCodeHandle,
      syncLeetCodeProgress,
      completeLeetCodeViaSandbox,
      markLessonCompleted,
      recordOaSubmission,
      submitCapstoneProject,
      checkInSessionAttendance,
      askTopicDoubt,
    ],
  )

  return <StudentDataContext.Provider value={value}>{children}</StudentDataContext.Provider>
}

export function useStudentData(): StudentDataContextValue {
  const ctx = useContext(StudentDataContext)
  if (!ctx) throw new Error("useStudentData must be used inside StudentDataProvider")
  return ctx
}
