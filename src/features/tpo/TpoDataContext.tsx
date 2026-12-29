import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { collection, doc, limit, onSnapshot, query, where } from "firebase/firestore"
import { useAuth } from "@/context/AuthContext"
import { db } from "@/lib/firebase"
import type { SessionAttendanceRecord } from "@/lib/lmsContent"
import type { PersistedCohortTelemetry } from "@/lib/tpoAnalytics"
import type { CollegeRecord, PersistedMastery, PersistedOaSubmission } from "@/types/lms"

interface TpoDataContextValue {
  college: CollegeRecord | null
  cohortTelemetry: PersistedCohortTelemetry[]
  cohortTopicMastery: PersistedMastery[]
  cohortOaSubmissions: PersistedOaSubmission[]
  cohortAttendanceRecords: SessionAttendanceRecord[]
  loading: boolean
  dataError: string
}

const TpoDataContext = createContext<TpoDataContextValue | undefined>(undefined)

export function TpoDataProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const collegeId = profile?.collegeId || ""

  const [college, setCollege] = useState<CollegeRecord | null>(null)
  const [cohortTelemetry, setCohortTelemetry] = useState<PersistedCohortTelemetry[]>([])
  const [cohortTopicMastery, setCohortTopicMastery] = useState<PersistedMastery[]>([])
  const [cohortOaSubmissions, setCohortOaSubmissions] = useState<PersistedOaSubmission[]>([])
  const [cohortAttendanceRecords, setCohortAttendanceRecords] = useState<SessionAttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [dataError, setDataError] = useState("")

  useEffect(() => {
    if (!user || !db || !collegeId) {
      setCollege(null)
      setCohortTelemetry([])
      setCohortTopicMastery([])
      setCohortOaSubmissions([])
      setCohortAttendanceRecords([])
      setDataError("")
      setLoading(false)
      return
    }

    setLoading(true)
    setDataError("")
    const settled = new Set<string>()
    const markSettled = (key: string) => {
      settled.add(key)
      if (settled.size >= 4) setLoading(false)
    }
    const onErr = (key: string, label: string) => (err: unknown) => {
      markSettled(key)
      const msg = err instanceof Error ? err.message : String(err)
      setDataError(`Could not load ${label}: ${msg}`)
    }

    const unsubs = [
      onSnapshot(
        doc(db, "colleges", collegeId),
        (snap) => {
          setCollege(
            snap.exists() ? { id: snap.id, ...(snap.data() as Omit<CollegeRecord, "id">) } : null,
          )
        },
        (err) => {
          setCollege(null)
          setDataError(`Could not load college metadata: ${err instanceof Error ? err.message : String(err)}`)
        },
      ),
      onSnapshot(
        query(collection(db, "cohort_telemetry"), where("collegeId", "==", collegeId), limit(500)),
        (snap) => {
          setCohortTelemetry(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PersistedCohortTelemetry, "id">),
            })),
          )
          markSettled("telemetry")
        },
        onErr("telemetry", "cohort telemetry"),
      ),
      onSnapshot(
        query(collection(db, "topic_mastery"), where("collegeId", "==", collegeId), limit(1000)),
        (snap) => {
          setCohortTopicMastery(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PersistedMastery, "id">) })),
          )
          markSettled("mastery")
        },
        onErr("mastery", "topic mastery"),
      ),
      onSnapshot(
        query(collection(db, "oa_submissions"), where("collegeId", "==", collegeId), limit(1000)),
        (snap) => {
          setCohortOaSubmissions(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PersistedOaSubmission, "id">),
            })),
          )
          markSettled("oa")
        },
        onErr("oa", "OA submissions"),
      ),
      onSnapshot(
        query(collection(db, "session_attendance"), where("collegeId", "==", collegeId), limit(1000)),
        (snap) => {
          setCohortAttendanceRecords(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<SessionAttendanceRecord, "id">),
            })),
          )
          markSettled("attendance")
        },
        onErr("attendance", "attendance records"),
      ),
    ]

    return () => {
      unsubs.forEach((fn) => fn())
    }
  }, [user, collegeId])

  const value = useMemo<TpoDataContextValue>(
    () => ({
      college,
      cohortTelemetry,
      cohortTopicMastery,
      cohortOaSubmissions,
      cohortAttendanceRecords,
      loading,
      dataError,
    }),
    [college, cohortTelemetry, cohortTopicMastery, cohortOaSubmissions, cohortAttendanceRecords, loading, dataError],
  )

  return <TpoDataContext.Provider value={value}>{children}</TpoDataContext.Provider>
}

export function useTpoData(): TpoDataContextValue {
  const ctx = useContext(TpoDataContext)
  if (!ctx) throw new Error("useTpoData must be used inside TpoDataProvider")
  return ctx
}
