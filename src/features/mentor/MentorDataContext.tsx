import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore"
import { useAuth } from "@/context/AuthContext"
import { db, handleFirestoreError, OperationType } from "@/lib/firebase"
import { makeDocId } from "@/lib/firestoreHelpers"
import {
  extractLeetCodeSlug,
  type BatchSessionRecord,
  type CertificateRecord,
  type LeetCodeAssignmentRecord,
  type LessonRecord,
  type OaProblemRecord,
  type ProgramSlug,
  type SessionAttendanceRecord,
  type TopicDoubtRecord,
} from "@/lib/lmsContent"
import type { PersistedCohortTelemetry } from "@/lib/tpoAnalytics"
import type {
  CollegeRecord,
  CohortRecord,
  PersistedProjectSubmission,
} from "@/types/lms"

interface MentorDataContextValue {
  colleges: CollegeRecord[]
  cohorts: CohortRecord[]
  lessons: LessonRecord[]
  leetcodeAssignments: LeetCodeAssignmentRecord[]
  oaProblems: OaProblemRecord[]
  batchSessions: BatchSessionRecord[]
  sessionCodes: Record<string, string>
  cohortTelemetry: PersistedCohortTelemetry[]
  cohortAttendanceRecords: SessionAttendanceRecord[]
  topicDoubts: TopicDoubtRecord[]
  certificates: CertificateRecord[]
  projectsForReview: PersistedProjectSubmission[]
  dataError: string
  saveLesson: (
    payload: Omit<LessonRecord, "id" | "createdBy" | "updatedAt"> & { id?: string },
  ) => Promise<void>
  toggleLessonPublished: (lessonId: string, published: boolean) => Promise<void>
  reorderLessons: (updates: { id: string; orderIndex: number }[]) => Promise<void>
  deleteLesson: (lessonId: string) => Promise<void>
  createLeetCodeAssignment: (
    payload: Omit<LeetCodeAssignmentRecord, "id" | "createdBy" | "createdAt">,
  ) => Promise<void>
  updateLeetCodeAssignment: (
    id: string,
    payload: Omit<LeetCodeAssignmentRecord, "id" | "createdBy" | "createdAt">,
  ) => Promise<void>
  deleteLeetCodeAssignment: (id: string) => Promise<void>
  createOaProblem: (
    payload: Omit<OaProblemRecord, "id" | "createdBy" | "createdAt">,
  ) => Promise<string>
  createBatchSession: (payload: {
    collegeId: string
    cohortId: string
    title: string
    sessionDate: string
    checkInCode: string
  }) => Promise<string>
  setBatchSessionActive: (sessionId: string, active: boolean) => Promise<void>
  closeAndMarkRemainingAbsent: (payload: {
    session: BatchSessionRecord
    cohortStudents: PersistedCohortTelemetry[]
  }) => Promise<number>
  markStudentAttendance: (payload: {
    sessionId: string
    cohortId: string
    collegeId: string
    userId: string
    studentName: string
    status: "present" | "absent"
  }) => Promise<void>
  replyTopicDoubt: (doubtId: string, reply: string) => Promise<void>
  issueCertificate: (payload: {
    userId: string
    studentName: string
    studentHandle: string
    programSlug: ProgramSlug
    programTitle: string
    cohortName: string
  }) => Promise<string>
  gradeCapstoneProject: (payload: {
    projectId: string
    status: "verified" | "changes_requested"
    rubricArchitecture: number
    rubricEdgeCases: number
    rubricDeployment: number
    mentorNotes: string
  }) => Promise<void>
}

const MentorDataContext = createContext<MentorDataContextValue | undefined>(undefined)

function splitTestCasesJson(rawJson: string): { publicJson: string; hiddenJson: string } {
  try {
    const parsed = JSON.parse(rawJson)
    if (!Array.isArray(parsed)) return { publicJson: rawJson, hiddenJson: "[]" }
    const publicCases = parsed.filter(
      (item) => !(item && typeof item === "object" && (item as { hidden?: boolean }).hidden),
    )
    const hiddenCases = parsed.filter(
      (item) => Boolean(item && typeof item === "object" && (item as { hidden?: boolean }).hidden),
    )
    return {
      publicJson: JSON.stringify(publicCases),
      hiddenJson: JSON.stringify(hiddenCases),
    }
  } catch {
    return { publicJson: rawJson, hiddenJson: "[]" }
  }
}

export function MentorDataProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()

  const [colleges, setColleges] = useState<CollegeRecord[]>([])
  const [cohorts, setCohorts] = useState<CohortRecord[]>([])
  const [lessons, setLessons] = useState<LessonRecord[]>([])
  const [leetcodeAssignments, setLeetCodeAssignments] = useState<LeetCodeAssignmentRecord[]>([])
  const [oaProblems, setOaProblems] = useState<OaProblemRecord[]>([])
  const [batchSessions, setBatchSessions] = useState<BatchSessionRecord[]>([])
  const [sessionCodes, setSessionCodes] = useState<Record<string, string>>({})
  const [cohortTelemetry, setCohortTelemetry] = useState<PersistedCohortTelemetry[]>([])
  const [cohortAttendanceRecords, setCohortAttendanceRecords] = useState<SessionAttendanceRecord[]>([])
  const [topicDoubts, setTopicDoubts] = useState<TopicDoubtRecord[]>([])
  const [certificates, setCertificates] = useState<CertificateRecord[]>([])
  const [projectsForReview, setProjectsForReview] = useState<PersistedProjectSubmission[]>([])
  const [dataError, setDataError] = useState("")

  useEffect(() => {
    if (!user || !db) {
      setColleges([])
      setCohorts([])
      setLessons([])
      setLeetCodeAssignments([])
      setOaProblems([])
      setBatchSessions([])
      setSessionCodes({})
      setCohortTelemetry([])
      setCohortAttendanceRecords([])
      setTopicDoubts([])
      setCertificates([])
      setProjectsForReview([])
      setDataError("")
      return
    }

    const onListenerError = (label: string) => (err: unknown) => {
      setDataError(`Could not load ${label}: ${err instanceof Error ? err.message : String(err)}`)
    }

    const unsubs = [
      onSnapshot(
        query(collection(db, "colleges"), limit(200)),
        (snap) => {
          setColleges(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CollegeRecord, "id">) })))
        },
        onListenerError("colleges"),
      ),
      onSnapshot(
        query(collection(db, "cohorts"), limit(300)),
        (snap) => {
          setCohorts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CohortRecord, "id">) })))
        },
        onListenerError("cohorts"),
      ),
      onSnapshot(
        query(collection(db, "lessons"), limit(200)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonRecord, "id">) }))
          list.sort((a, b) => a.orderIndex - b.orderIndex)
          setLessons(list)
        },
        onListenerError("lessons"),
      ),
      onSnapshot(
        query(collection(db, "leetcode_assignments"), limit(200)),
        (snap) => {
          setLeetCodeAssignments(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<LeetCodeAssignmentRecord, "id">),
            })),
          )
        },
        onListenerError("LeetCode assignments"),
      ),
      onSnapshot(
        query(collection(db, "oa_problems"), limit(200)),
        (snap) => {
          setOaProblems(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OaProblemRecord, "id">) })),
          )
        },
        onListenerError("OA problems"),
      ),
      onSnapshot(
        query(collection(db, "batch_sessions"), limit(300)),
        (snap) => {
          setBatchSessions(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BatchSessionRecord, "id">) })),
          )
        },
        onListenerError("batch sessions"),
      ),
      onSnapshot(
        query(collection(db, "batch_session_secrets"), limit(300)),
        (snap) => {
          const map: Record<string, string> = {}
          snap.docs.forEach((d) => {
            const code = d.data()?.checkInCode
            if (typeof code === "string") map[d.id] = code
          })
          setSessionCodes(map)
        },
        onListenerError("session check-in codes"),
      ),
      onSnapshot(
        query(collection(db, "cohort_telemetry"), limit(500)),
        (snap) => {
          setCohortTelemetry(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PersistedCohortTelemetry, "id">),
            })),
          )
        },
        onListenerError("cohort telemetry"),
      ),
      onSnapshot(
        query(collection(db, "session_attendance"), limit(1000)),
        (snap) => {
          setCohortAttendanceRecords(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<SessionAttendanceRecord, "id">),
            })),
          )
        },
        onListenerError("attendance"),
      ),
      onSnapshot(
        query(collection(db, "topic_doubts"), limit(300)),
        (snap) => {
          setTopicDoubts(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TopicDoubtRecord, "id">) })),
          )
        },
        onListenerError("doubts"),
      ),
      onSnapshot(
        query(collection(db, "certificates"), limit(500)),
        (snap) => {
          setCertificates(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CertificateRecord, "id">) })),
          )
        },
        onListenerError("certificates"),
      ),
      onSnapshot(
        query(collection(db, "project_submissions"), limit(300)),
        (snap) => {
          setProjectsForReview(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PersistedProjectSubmission, "id">),
            })),
          )
        },
        onListenerError("capstone projects"),
      ),
    ]

    return () => {
      unsubs.forEach((fn) => fn())
    }
  }, [user])

  const saveLesson = useCallback(
    async (payload: Omit<LessonRecord, "id" | "createdBy" | "updatedAt"> & { id?: string }) => {
      if (!user || !db) return
      const id = payload.id || makeDocId("lesson")
      const existing = payload.id ? lessons.find((l) => l.id === payload.id) : undefined
      const lessonDoc: Record<string, unknown> = {
        programSlug: payload.programSlug,
        stageId: payload.stageId.slice(0, 40),
        orderIndex: Math.min(200, Math.max(0, payload.orderIndex)),
        title: payload.title.trim().slice(0, 140),
        summary: payload.summary.trim().slice(0, 500),
        cohortId: (payload.cohortId ?? "all-cohorts").trim().slice(0, 128) || "all-cohorts",
        published: payload.published,
        createdBy: existing?.createdBy || user.uid,
        updatedAt: serverTimestamp(),
      }

      const cleanDocUrl = (payload.documentUrl ?? "").trim().slice(0, 1000)
      if (cleanDocUrl) {
        lessonDoc.documentUrl = cleanDocUrl
        lessonDoc.documentTitle = (payload.documentTitle ?? "").trim().slice(0, 160)
        lessonDoc.documentKind = payload.documentKind ?? "pdf"
      }

      const cleanVideoUrl = (payload.videoUrl ?? "").trim().slice(0, 1000)
      if (cleanVideoUrl) {
        lessonDoc.videoUrl = cleanVideoUrl
        lessonDoc.videoTitle = (payload.videoTitle ?? "").trim().slice(0, 160)
      }

      // Preserve optional legacy markdown/code fields only when explicitly supplied.
      if (payload.markdownBody && payload.markdownBody.trim().length > 0) {
        lessonDoc.markdownBody = payload.markdownBody.slice(0, 20000)
      }

      const batch = writeBatch(db)
      if (payload.testCasesJson && payload.testCasesJson.trim().length > 0) {
        const { publicJson, hiddenJson } = splitTestCasesJson(payload.testCasesJson)
        lessonDoc.starterLanguage = payload.starterLanguage ?? "python"
        lessonDoc.functionName = (payload.functionName ?? "solve").slice(0, 64)
        lessonDoc.starterCode = (payload.starterCode ?? "").slice(0, 8000)
        lessonDoc.testCasesJson = publicJson.slice(0, 8000)
        batch.set(doc(db, "lesson_tests", id), {
          testCasesJson: hiddenJson.slice(0, 24000),
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        })
      }

      batch.set(doc(db, "lessons", id), lessonDoc)
      await batch.commit()
    },
    [user, lessons],
  )

  const toggleLessonPublished = useCallback(
    async (lessonId: string, published: boolean) => {
      if (!user || !db) return
      await updateDoc(doc(db, "lessons", lessonId), {
        published,
        updatedAt: serverTimestamp(),
      })
    },
    [user],
  )

  const reorderLessons = useCallback(
    async (updates: { id: string; orderIndex: number }[]) => {
      if (!user || !db || updates.length === 0) return
      const batch = writeBatch(db)
      for (const item of updates) {
        batch.update(doc(db, "lessons", item.id), {
          orderIndex: Math.min(200, Math.max(0, item.orderIndex)),
          updatedAt: serverTimestamp(),
        })
      }
      await batch.commit()
    },
    [user],
  )

  const deleteLesson = useCallback(
    async (lessonId: string) => {
      if (!user || !db) return
      await deleteDoc(doc(db, "lessons", lessonId))
      await deleteDoc(doc(db, "lesson_tests", lessonId)).catch(() => {})
    },
    [user],
  )

  const createLeetCodeAssignment = useCallback(
    async (payload: Omit<LeetCodeAssignmentRecord, "id" | "createdBy" | "createdAt">) => {
      if (!user || !db) return
      const id = makeDocId("lca")
      const docData: Record<string, unknown> = {
        cohortId: payload.cohortId.slice(0, 128),
        programSlug: payload.programSlug,
        title: payload.title.trim().slice(0, 140),
        slug: extractLeetCodeSlug(payload.slug).slice(0, 120),
        difficulty: payload.difficulty,
        dueDate: payload.dueDate.trim().slice(0, 32),
        notes: payload.notes.trim().slice(0, 1000),
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      }
      if (payload.starterLanguage && payload.starterCode && payload.testCasesJson) {
        docData.starterLanguage = payload.starterLanguage
        docData.functionName = (payload.functionName || "solve").slice(0, 64)
        docData.starterCode = payload.starterCode.slice(0, 8000)
        docData.testCasesJson = payload.testCasesJson.slice(0, 8000)
      }
      await setDoc(doc(db, "leetcode_assignments", id), docData)
    },
    [user],
  )

  const updateLeetCodeAssignment = useCallback(
    async (
      id: string,
      payload: Omit<LeetCodeAssignmentRecord, "id" | "createdBy" | "createdAt">,
    ) => {
      if (!user || !db) return
      await updateDoc(doc(db, "leetcode_assignments", id), {
        cohortId: payload.cohortId.slice(0, 128),
        programSlug: payload.programSlug,
        title: payload.title.trim().slice(0, 140),
        slug: extractLeetCodeSlug(payload.slug).slice(0, 120),
        difficulty: payload.difficulty,
        dueDate: payload.dueDate.trim().slice(0, 32),
        notes: payload.notes.trim().slice(0, 1000),
      })
    },
    [user],
  )

  const deleteLeetCodeAssignment = useCallback(
    async (id: string) => {
      if (!user || !db) return
      await deleteDoc(doc(db, "leetcode_assignments", id))
    },
    [user],
  )

  const createOaProblem = useCallback(
    async (payload: Omit<OaProblemRecord, "id" | "createdBy" | "createdAt">): Promise<string> => {
      const id = makeDocId("oap")
      if (!user || !db) return id
      // Keep visible samples in oa_problems; isolate hidden grader tests in mentor/admin/server-only oa_problem_tests.
      const { publicJson, hiddenJson } = splitTestCasesJson(payload.testCasesJson)
      const batch = writeBatch(db)
      batch.set(doc(db, "oa_problems", id), {
        title: payload.title.trim().slice(0, 140),
        tier: payload.tier,
        difficulty: payload.difficulty,
        companyStyle: (payload.companyStyle || "SMK Campus Cohort Bank").slice(0, 120),
        durationMinutes: payload.durationMinutes ?? 30,
        statement: payload.statement.slice(0, 6000),
        constraints: payload.constraints.slice(0, 10),
        optimalTime: payload.optimalTime.slice(0, 40),
        optimalSpace: payload.optimalSpace.slice(0, 40),
        complexityNotes: payload.complexityNotes.slice(0, 1000),
        roadmapSlug: payload.roadmapSlug,
        roadmapStageId: payload.roadmapStageId.slice(0, 40),
        roadmapTopicLabel: payload.roadmapTopicLabel.slice(0, 140),
        functionNamesJson: payload.functionNamesJson.slice(0, 1000),
        starterCodeJson: payload.starterCodeJson.slice(0, 12000),
        testCasesJson: publicJson.slice(0, 12000),
        published: payload.published,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      })
      batch.set(doc(db, "oa_problem_tests", id), {
        testCasesJson: hiddenJson.slice(0, 24000),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      })
      await batch.commit()
      return id
    },
    [user],
  )

  const createBatchSession = useCallback(
    async (payload: {
      collegeId: string
      cohortId: string
      title: string
      sessionDate: string
      checkInCode: string
    }): Promise<string> => {
      if (!user || !db) return ""
      const id = makeDocId("sess")
      const cleanCode = payload.checkInCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "")
      if (cleanCode.length < 4 || cleanCode.length > 16) {
        throw new Error("Check-in code must be 4–16 alphanumeric characters.")
      }
      const bytes = new Uint8Array(32)
      crypto.getRandomValues(bytes)
      const totpSecret = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")

      // Split plaintext check-in code & HMAC secret into mentor/admin/server-only collection.
      const batch = writeBatch(db)
      batch.set(doc(db, "batch_sessions", id), {
        collegeId: payload.collegeId,
        cohortId: payload.cohortId,
        title: payload.title.trim().slice(0, 140),
        sessionDate: payload.sessionDate.trim().slice(0, 32),
        active: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      })
      batch.set(doc(db, "batch_session_secrets", id), {
        checkInCode: cleanCode,
        totpSecret,
        updatedAt: serverTimestamp(),
      })
      await batch.commit()
      return id
    },
    [user],
  )

  const setBatchSessionActive = useCallback(async (sessionId: string, active: boolean) => {
    if (!user || !db) return
    await updateDoc(doc(db, "batch_sessions", sessionId), {
      active,
      closedAt: active ? null : serverTimestamp(),
    })
  }, [user])

  const closeAndMarkRemainingAbsent = useCallback(
    async (payload: {
      session: BatchSessionRecord
      cohortStudents: PersistedCohortTelemetry[]
    }): Promise<number> => {
      if (!user || !db) return 0
      const markedUserIds = new Set(
        cohortAttendanceRecords
          .filter((a) => a.sessionId === payload.session.id)
          .map((a) => a.userId),
      )
      const unmarked = payload.cohortStudents.filter((s) => !markedUserIds.has(s.userId))
      const batch = writeBatch(db)
      batch.update(doc(db, "batch_sessions", payload.session.id), {
        active: false,
        closedAt: serverTimestamp(),
      })
      for (const stu of unmarked) {
        const attId = `${payload.session.id}_${stu.userId}`
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .slice(0, 128)
        batch.set(doc(db, "session_attendance", attId), {
          sessionId: payload.session.id,
          cohortId: payload.session.cohortId,
          collegeId: payload.session.collegeId,
          userId: stu.userId,
          studentName: stu.displayName.slice(0, 100),
          status: "absent",
          source: "mentor",
          recordedAt: serverTimestamp(),
        })
      }
      await batch.commit()
      return unmarked.length
    },
    [user, cohortAttendanceRecords],
  )

  const markStudentAttendance = useCallback(
    async (payload: {
      sessionId: string
      cohortId: string
      collegeId: string
      userId: string
      studentName: string
      status: "present" | "absent"
    }) => {
      if (!user || !db) return
      const attId = `${payload.sessionId}_${payload.userId}`
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 128)
      await setDoc(doc(db, "session_attendance", attId), {
        sessionId: payload.sessionId,
        cohortId: payload.cohortId,
        collegeId: payload.collegeId,
        userId: payload.userId,
        studentName: payload.studentName.slice(0, 100),
        status: payload.status,
        source: "mentor",
        recordedAt: serverTimestamp(),
      })
    },
    [user],
  )

  const replyTopicDoubt = useCallback(
    async (doubtId: string, reply: string) => {
      if (!user || !db) return
      await updateDoc(doc(db, "topic_doubts", doubtId), {
        status: "answered",
        mentorReply: reply.trim().slice(0, 3000),
        repliedBy: (profile?.fullName || "SMK Mentor").slice(0, 120),
        repliedAt: serverTimestamp(),
      })
    },
    [user, profile?.fullName],
  )

  const issueCertificate = useCallback(
    async (payload: {
      userId: string
      studentName: string
      studentHandle: string
      programSlug: ProgramSlug
      programTitle: string
      cohortName: string
    }): Promise<string> => {
      const duplicate = certificates.find(
        (c) => c.userId === payload.userId && c.programSlug === payload.programSlug,
      )
      if (duplicate) {
        throw new Error(`Certificate already issued (${duplicate.id}) for this track.`)
      }
      const certId = makeDocId("SMK-CERT").toUpperCase().slice(0, 48)
      if (!user || !db) return certId
      await setDoc(doc(db, "certificates", certId), {
        userId: payload.userId,
        studentName: payload.studentName.slice(0, 100),
        studentHandle: payload.studentHandle,
        programSlug: payload.programSlug,
        programTitle: payload.programTitle.slice(0, 140),
        cohortName: payload.cohortName.slice(0, 140),
        issuedBy: user.uid,
        issuedAt: serverTimestamp(),
      })
      return certId
    },
    [user, certificates],
  )

  const gradeCapstoneProject = useCallback(
    async (payload: {
      projectId: string
      status: "verified" | "changes_requested"
      rubricArchitecture: number
      rubricEdgeCases: number
      rubricDeployment: number
      mentorNotes: string
    }) => {
      if (!user || !db) return
      try {
        await updateDoc(doc(db, "project_submissions", payload.projectId), {
          status: payload.status,
          rubricArchitecture: Math.min(10, Math.max(0, payload.rubricArchitecture)),
          rubricEdgeCases: Math.min(10, Math.max(0, payload.rubricEdgeCases)),
          rubricDeployment: Math.min(10, Math.max(0, payload.rubricDeployment)),
          mentorNotes: payload.mentorNotes.trim().slice(0, 1000),
          reviewedAt: serverTimestamp(),
        })
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `project_submissions/${payload.projectId}`)
      }
    },
    [user],
  )

  const value = useMemo<MentorDataContextValue>(
    () => ({
      colleges,
      cohorts,
      lessons,
      leetcodeAssignments,
      oaProblems,
      batchSessions,
      sessionCodes,
      cohortTelemetry,
      cohortAttendanceRecords,
      topicDoubts,
      certificates,
      projectsForReview,
      dataError,
      saveLesson,
      toggleLessonPublished,
      reorderLessons,
      deleteLesson,
      createLeetCodeAssignment,
      updateLeetCodeAssignment,
      deleteLeetCodeAssignment,
      createOaProblem,
      createBatchSession,
      setBatchSessionActive,
      closeAndMarkRemainingAbsent,
      markStudentAttendance,
      replyTopicDoubt,
      issueCertificate,
      gradeCapstoneProject,
    }),
    [
      colleges,
      cohorts,
      lessons,
      leetcodeAssignments,
      oaProblems,
      batchSessions,
      sessionCodes,
      cohortTelemetry,
      cohortAttendanceRecords,
      topicDoubts,
      certificates,
      projectsForReview,
      dataError,
      saveLesson,
      toggleLessonPublished,
      reorderLessons,
      deleteLesson,
      createLeetCodeAssignment,
      updateLeetCodeAssignment,
      deleteLeetCodeAssignment,
      createOaProblem,
      createBatchSession,
      setBatchSessionActive,
      closeAndMarkRemainingAbsent,
      markStudentAttendance,
      replyTopicDoubt,
      issueCertificate,
      gradeCapstoneProject,
    ],
  )

  return <MentorDataContext.Provider value={value}>{children}</MentorDataContext.Provider>
}

export function useMentorData(): MentorDataContextValue {
  const ctx = useContext(MentorDataContext)
  if (!ctx) throw new Error("useMentorData must be used inside MentorDataProvider")
  return ctx
}
