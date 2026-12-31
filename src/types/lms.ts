import type { Timestamp } from "firebase/firestore"
import type { SupportedLanguage } from "@/lib/codeRunner"
import type { BtechYear } from "@/lib/diagnosticEngine"
import type {
  DiagnosticAxis,
  DiagnosticReviewItem,
  DiagnosticSessionKind,
  StudyPlanStep,
} from "@/lib/diagnosticTypes"
import type { BtechBranch, LeetCodeStats, ProgramSlug } from "@/lib/lmsContent"

export type UserRole = "student" | "tpo" | "mentor" | "admin"

export interface UserProfile {
  uid: string
  fullName: string
  email: string
  role: UserRole
  collegeId: string
  cohortId: string
  inviteCode: string
  handle: string
  btechYear: BtechYear
  rollNo: string
  branch: BtechBranch
  phone: string
  leetcodeUsername: string
  leetcodeVerified: boolean
  leetcodeVerificationCode: string
  leetcodeStats?: LeetCodeStats
  onboardingComplete: boolean
}

export interface PersistedDiagnostic {
  id: string
  userId: string
  btechYear: BtechYear
  targetTier: string
  overallScore: number
  problemSolving: number
  complexityIntuition: number
  implementationSpeed: number
  stackReadiness: number
  codeTracing?: number
  liveDebugging?: number
  theta?: number
  se?: number
  ciMargin?: number
  readinessBand?: "Foundation" | "Assessment-Ready" | "Product-Ready"
  estimatedWeeks?: number
  questionCount?: number
  mode?: "official" | "practice"
  sessionKind?: DiagnosticSessionKind
  focusAxes?: DiagnosticAxis[]
  askedIds?: string[]
  skippedRecentCount?: number
  reviewItems?: DiagnosticReviewItem[]
  studyPlan?: StudyPlanStep[]
  elapsedSeconds?: number
  debugTaskId?: string
  debugPassed?: boolean
  debugGraderStatus?: "ok" | "degraded" | "compile_error"
  bankVersion?: string
  recommendedSlug: ProgramSlug
  recommendedStageId: string
  createdAt?: Timestamp | null
}

export interface PersistedMastery {
  id: string
  userId: string
  collegeId?: string
  programSlug: ProgramSlug
  topicId: string
  topicTitle: string
  status: "verified"
}

export interface PersistedOaSubmission {
  id: string
  assessmentId: string
  problemId: string
  userId: string
  collegeId?: string
  cohortId?: string
  language: SupportedLanguage
  sourceCode: string
  passedCount: number
  totalCount: number
  runtimeMs: number
  status: "passed" | "partial" | "failed"
  submittedAt?: unknown
}

export interface PersistedProjectSubmission {
  id: string
  userId: string
  studentName: string
  studentHandle: string
  programSlug: "web-development" | "machine-learning"
  title: string
  repoUrl: string
  liveUrl: string
  status: "pending" | "verified" | "changes_requested"
  rubricArchitecture: number
  rubricEdgeCases: number
  rubricDeployment: number
  mentorNotes: string
}

export interface CollegeRecord {
  id: string
  name: string
  city: string
}

export interface CohortRecord {
  id: string
  collegeId: string
  collegeName: string
  name: string
  targetYear: BtechYear
  inviteCode: string
  active: boolean
}

export interface ScheduledOaRecord {
  id: string
  title: string
  tier: "Service / Core IT" | "Product Engineering"
  durationMinutes: number
  cohortId: string
  problemIds?: string[]
  published: boolean
}

export interface CampusEnquiryRecord {
  id: string
  name: string
  email: string
  interest: string
  batchYear: string
  note: string
  createdAt?: Timestamp | null
}

export function getDefaultRouteForRole(role?: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin"
    case "mentor":
      return "/mentor"
    case "tpo":
      return "/tpo"
    case "student":
    default:
      return "/portal"
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "admin":
      return "Platform Admin"
    case "mentor":
      return "Faculty Mentor"
    case "tpo":
      return "College TPO"
    case "student":
    default:
      return "Student"
  }
}

export function getWorkspaceLabelForPath(targetPath: string): string {
  if (targetPath.startsWith("/admin")) return "Admin Console"
  if (targetPath.startsWith("/mentor")) return "Mentor Studio"
  if (targetPath.startsWith("/tpo")) return "TPO Command Center"
  if (targetPath.startsWith("/diagnostic")) return "Readiness Diagnostic"
  if (targetPath.startsWith("/verify")) return "Skill Transcript"
  if (targetPath.startsWith("/demo")) return "Interactive Demo"
  return "Student Portal"
}
