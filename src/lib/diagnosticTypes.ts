import type { CodeTestCase, SupportedLanguage } from "./codeRunner"

export type BtechYear = "2nd Year" | "3rd Year" | "Final Year"

export type TargetHiringTier =
  | "Service / Mass Recruiter"
  | "Product Startup / Engineering"
  | "Full-Stack / AI Role"

export type DiagnosticObjectiveAxis =
  | "problemSolving"
  | "complexityIntuition"
  | "codeTracing"
  | "stackCoreCs"

export type DiagnosticAxis = DiagnosticObjectiveAxis | "liveDebugging"

export type DiagnosticFormat = "mcq" | "complexity" | "trace" | "core-cs"

export type DiagnosticDifficulty = "Easy" | "Medium" | "Hard"

export type DiagnosticMode = "official" | "practice"

export type DiagnosticSessionKind = "full" | "focus" | "axis"

export type DiagnosticReadinessBand = "Foundation" | "Assessment-Ready" | "Product-Ready"

export type ProgramSlug = "python" | "dsa" | "web-development" | "machine-learning"

export interface DiagnosticOption {
  id: string
  label: string
}

export interface PublicDiagnosticItem {
  kind: "objective"
  id: string
  axis: DiagnosticObjectiveAxis
  format: DiagnosticFormat
  difficulty: DiagnosticDifficulty
  prompt: string
  codeSnippet?: string
  options: DiagnosticOption[]
  trackTag?: TargetHiringTier | "all"
}

export interface PublicDebugChallenge {
  kind: "debug"
  id: string
  axis: "liveDebugging"
  difficulty: DiagnosticDifficulty
  title: string
  prompt: string
  hint: string
  functionNames: Record<SupportedLanguage, string>
  buggyStarter: Record<SupportedLanguage, string>
  sampleTestCases: CodeTestCase[]
}

export interface DiagnosticAxisCounts {
  problemSolving: number
  complexityIntuition: number
  codeTracing: number
  stackCoreCs: number
  liveDebugging: number
}

export interface DiagnosticAxesScores {
  problemSolving: number
  complexityIntuition: number
  codeTracing: number
  liveDebugging: number
  stackCoreCs: number
}

export interface StudyPlanStep {
  title: string
  reason: string
  programSlug: ProgramSlug
  stageId: string
  href: string
  priority: "Priority 1" | "Priority 2" | "Priority 3"
}

export interface DiagnosticReviewItem {
  id: string
  kind: "objective" | "debug"
  axis: DiagnosticAxis
  difficulty: DiagnosticDifficulty
  prompt: string
  conceptLabel: string
  correct: boolean
  selectedLabel: string
  correctLabel: string
  explanation: string
  roadmapSlug: ProgramSlug
  stageId: string
  href: string
  rapidGuess?: boolean
}

export interface DiagnosticPersonalizedSignals {
  priorScore?: number
  solvedProblems?: number
  verifiedTopics?: number
  weakAxes?: DiagnosticAxis[]
  branch?: string
}

export interface DiagnosticResultV2 {
  bankVersion: string
  mode: DiagnosticMode
  sessionKind?: DiagnosticSessionKind
  focusAxes?: DiagnosticAxis[]
  skippedRecentCount?: number
  persisted: boolean
  nextOfficialAt: string | null
  btechYear: BtechYear
  targetTier: TargetHiringTier
  overallScore: number
  ciMargin: number
  theta: number
  se: number
  readinessBand: DiagnosticReadinessBand
  estimatedWeeksToReady: number
  questionCount: number
  elapsedSeconds: number
  axes: DiagnosticAxesScores
  recommendedSlug: ProgramSlug
  recommendedStageId: string
  studyPlan: StudyPlanStep[]
  reviewItems: DiagnosticReviewItem[]
  debugPassed: boolean
  debugGraderStatus: "ok" | "degraded" | "compile_error"
  debugPassedCount: number
  debugTotalCount: number
  debugCompileError?: string
  claimToken?: string
  completedAt: string
}

export interface DiagnosticStartResponse {
  sessionToken: string
  mode: DiagnosticMode
  sessionKind?: DiagnosticSessionKind
  focusAxes?: DiagnosticAxis[]
  skippedRecentCount?: number
  personalizedSignals?: DiagnosticPersonalizedSignals
  practiceReason?: "guest" | "admin_not_configured" | "unverified_email" | "cooldown" | "auth_error" | null
  nextOfficialAt: string | null
  totalSteps: number
  stepIndex: number
  item: PublicDiagnosticItem | PublicDebugChallenge
  axisCounts: DiagnosticAxisCounts
}

export interface DiagnosticAnswerResponse {
  sessionToken: string
  stepIndex: number
  totalSteps: number
  axisCounts: DiagnosticAxisCounts
  readyToFinish?: boolean
  item: PublicDiagnosticItem | PublicDebugChallenge
}
