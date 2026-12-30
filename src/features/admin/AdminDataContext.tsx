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
import type { BtechYear } from "@/lib/diagnosticEngine"
import type { PersistedCohortTelemetry } from "@/lib/tpoAnalytics"
import type {
  CampusEnquiryRecord,
  CollegeRecord,
  CohortRecord,
  UserProfile,
  UserRole,
} from "@/types/lms"

interface AdminDataContextValue {
  colleges: CollegeRecord[]
  cohorts: CohortRecord[]
  managedUsers: UserProfile[]
  enquiries: CampusEnquiryRecord[]
  cohortTelemetry: PersistedCohortTelemetry[]
  certificatesCount: number
  pendingProjectsCount: number
  dataError: string
  createCollege: (name: string, city: string) => Promise<void>
  deleteCollege: (collegeId: string) => Promise<void>
  createCohort: (payload: {
    collegeId: string
    collegeName: string
    name: string
    targetYear: BtechYear
    inviteCode: string
  }) => Promise<void>
  toggleCohortActive: (cohortId: string, active: boolean) => Promise<void>
  deleteCohort: (cohortId: string) => Promise<void>
  assignUserRole: (payload: {
    targetUid: string
    role: UserRole
    collegeId: string
  }) => Promise<void>
  deleteUserAccount: (targetUid: string) => Promise<{
    authDeleted: boolean
    firestoreDeletedCount: number
  }>
}

const AdminDataContext = createContext<AdminDataContextValue | undefined>(undefined)

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const { user, isBootstrapAdmin } = useAuth()

  const [colleges, setColleges] = useState<CollegeRecord[]>([])
  const [cohorts, setCohorts] = useState<CohortRecord[]>([])
  const [managedUsers, setManagedUsers] = useState<UserProfile[]>([])
  const [enquiries, setEnquiries] = useState<CampusEnquiryRecord[]>([])
  const [cohortTelemetry, setCohortTelemetry] = useState<PersistedCohortTelemetry[]>([])
  const [certificatesCount, setCertificatesCount] = useState(0)
  const [pendingProjectsCount, setPendingProjectsCount] = useState(0)
  const [dataError, setDataError] = useState("")

  useEffect(() => {
    if (!user || !db) {
      setColleges([])
      setCohorts([])
      setManagedUsers([])
      setEnquiries([])
      setCohortTelemetry([])
      setCertificatesCount(0)
      setPendingProjectsCount(0)
      setDataError("")
      return
    }

    const onListenerError = (label: string) => (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err)
      setDataError(`Could not load ${label}: ${msg}`)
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
        query(collection(db, "cohort_telemetry"), limit(500)),
        (snap) => {
          setCohortTelemetry(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PersistedCohortTelemetry, "id">),
            })),
          )
        },
        onListenerError("telemetry"),
      ),
      onSnapshot(
        query(collection(db, "certificates"), limit(500)),
        (snap) => setCertificatesCount(snap.size),
        onListenerError("certificates"),
      ),
      onSnapshot(
        query(collection(db, "project_submissions"), limit(500)),
        (snap) => {
          const pending = snap.docs.filter((d) => d.data().status === "pending").length
          setPendingProjectsCount(pending)
        },
        onListenerError("projects"),
      ),
    ]

    if (isBootstrapAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, "users"), limit(500)),
          (snap) => {
            setManagedUsers(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })))
          },
          onListenerError("users"),
        ),
        onSnapshot(
          query(collection(db, "campus_enquiries"), limit(300)),
          (snap) => {
            const list = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<CampusEnquiryRecord, "id">),
            }))
            setEnquiries(list)
          },
          onListenerError("enquiries"),
        ),
      )
    }

    return () => {
      unsubs.forEach((fn) => fn())
    }
  }, [user, isBootstrapAdmin])

  const createCollege = useCallback(
    async (name: string, city: string) => {
      if (!user || !db) return
      const id = makeDocId("col")
      try {
        await setDoc(doc(db, "colleges", id), {
          name: name.trim().slice(0, 140),
          city: city.trim().slice(0, 80),
          createdBy: user.uid,
          createdAt: serverTimestamp(),
        })
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `colleges/${id}`)
      }
    },
    [user],
  )

  const deleteCollege = useCallback(async (collegeId: string) => {
    if (!user || !db) return
    await deleteDoc(doc(db, "colleges", collegeId))
  }, [user])

  const createCohort = useCallback(
    async (payload: {
      collegeId: string
      collegeName: string
      name: string
      targetYear: BtechYear
      inviteCode: string
    }) => {
      if (!user || !db) return
      const id = makeDocId("coh")
      const cleanCode = payload.inviteCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "")
      if (cleanCode.length < 4 || cleanCode.length > 32) {
        throw new Error("Invite code must be 4–32 characters (A–Z, 0–9, -).")
      }
      if (cohorts.some((c) => c.active && c.inviteCode.toUpperCase() === cleanCode)) {
        throw new Error(`Invite code "${cleanCode}" is already used by an active cohort.`)
      }
      try {
        await setDoc(doc(db, "cohorts", id), {
          collegeId: payload.collegeId,
          collegeName: payload.collegeName.slice(0, 140),
          name: payload.name.trim().slice(0, 120),
          targetYear: payload.targetYear,
          inviteCode: cleanCode,
          active: true,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
        })
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `cohorts/${id}`)
      }
    },
    [user, cohorts],
  )

  const toggleCohortActive = useCallback(
    async (cohortId: string, active: boolean) => {
      if (!user || !db) return
      await updateDoc(doc(db, "cohorts", cohortId), { active })
    },
    [user],
  )

  const deleteCohort = useCallback(async (cohortId: string) => {
    if (!user || !db) return
    await deleteDoc(doc(db, "cohorts", cohortId))
  }, [user])

  const assignUserRole = useCallback(
    async (payload: { targetUid: string; role: UserRole; collegeId: string }) => {
      if (!user || !isBootstrapAdmin || !db) {
        throw new Error("Only the verified bootstrap admin can assign roles.")
      }
      const targetUid = payload.targetUid.trim()
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(targetUid)) {
        throw new Error("Invalid target user ID.")
      }
      const collegeId = payload.collegeId.trim().slice(0, 128)
      if (payload.role === "tpo" && !collegeId) {
        throw new Error("Select a partner college before assigning the TPO role.")
      }
      try {
        // Atomic commit: prevents UI/rules split-brain and silent admin-demotion failures.
        const batch = writeBatch(db)
        batch.update(doc(db, "users", targetUid), {
          role: payload.role,
          collegeId,
          updatedAt: serverTimestamp(),
        })
        const adminRef = doc(db, "admins", targetUid)
        if (payload.role === "admin") {
          batch.set(adminRef, {
            grantedBy: user.uid,
            grantedAt: serverTimestamp(),
          })
        } else {
          batch.delete(adminRef)
        }
        await batch.commit()
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`)
      }
    },
    [user, isBootstrapAdmin],
  )

  const deleteUserAccount = useCallback(
    async (targetUid: string) => {
      if (!user || !isBootstrapAdmin) {
        throw new Error("Only the verified bootstrap admin can delete user accounts.")
      }
      const cleanUid = targetUid.trim()
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
        throw new Error("Invalid target user ID.")
      }
      const token = await user.getIdToken()
      const res = await fetch("/api/admin/delete-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ targetUid: cleanUid }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        authDeleted?: boolean
        firestoreDeletedCount?: number
        error?: string
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not delete user account.")
      }
      return {
        authDeleted: Boolean(data.authDeleted),
        firestoreDeletedCount: Number(data.firestoreDeletedCount || 0),
      }
    },
    [user, isBootstrapAdmin],
  )

  const value = useMemo<AdminDataContextValue>(
    () => ({
      colleges,
      cohorts,
      managedUsers,
      enquiries,
      cohortTelemetry,
      certificatesCount,
      pendingProjectsCount,
      dataError,
      createCollege,
      deleteCollege,
      createCohort,
      toggleCohortActive,
      deleteCohort,
      assignUserRole,
      deleteUserAccount,
    }),
    [
      colleges,
      cohorts,
      managedUsers,
      enquiries,
      cohortTelemetry,
      certificatesCount,
      pendingProjectsCount,
      dataError,
      createCollege,
      deleteCollege,
      createCohort,
      toggleCohortActive,
      deleteCohort,
      assignUserRole,
      deleteUserAccount,
    ],
  )

  return <AdminDataContext.Provider value={value}>{children}</AdminDataContext.Provider>
}

export function useAdminData(): AdminDataContextValue {
  const ctx = useContext(AdminDataContext)
  if (!ctx) throw new Error("useAdminData must be used inside AdminDataProvider")
  return ctx
}
