import { ALL_OA_PROBLEMS } from "@/data/problems"
import type { CodeTestCase, SupportedLanguage } from "./codeRunner"

export type OaTier =
  | "Service / Core IT"
  | "Product Engineering"
  | "Product Core"
  | "Advanced Product"

export interface OaProblem {
  id: string
  order?: number
  assessmentId: string
  title: string
  tier: OaTier
  pattern: string
  companyStyle: string
  difficulty: "Easy" | "Medium" | "Hard"
  durationMinutes: number
  statement: string
  constraints: string[]
  optimalTime: string
  optimalSpace: string
  complexityNotes: string
  hints: [string, string]
  roadmapSlug: "python" | "dsa"
  roadmapStageId: string
  roadmapTopicLabel: string
  functionNames: Record<SupportedLanguage, string>
  starterCode: Record<SupportedLanguage, string>
  testCases: CodeTestCase[]
}

export const OA_PROBLEMS: OaProblem[] = ALL_OA_PROBLEMS
