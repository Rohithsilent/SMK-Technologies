import type { OaProblem } from "@/lib/oaEngine"
import { ADVANCED_PRODUCT_PROBLEMS } from "./advancedProduct"
import { PRODUCT_CORE_PROBLEMS } from "./productCore"
import { SERVICE_CORE_PROBLEMS } from "./serviceCore"

export const PROBLEM_TIERS = [
  "Service / Core IT",
  "Product Core",
  "Advanced Product",
] as const

export const ALL_OA_PROBLEMS: OaProblem[] = [
  ...SERVICE_CORE_PROBLEMS,
  ...PRODUCT_CORE_PROBLEMS,
  ...ADVANCED_PRODUCT_PROBLEMS,
]

export const PROBLEM_PATTERNS: string[] = Array.from(
  new Set(ALL_OA_PROBLEMS.map((p) => p.pattern)),
).sort((a, b) => a.localeCompare(b))

export const PROBLEM_COMPANIES: string[] = Array.from(
  new Set(
    ALL_OA_PROBLEMS.flatMap((p) =>
      p.companyStyle
        .split("/")
        .map((c) => c.trim())
        .filter(Boolean),
    ),
  ),
).sort((a, b) => a.localeCompare(b))

export function findProblemById(
  id: string,
  extraProblems: OaProblem[] = [],
): OaProblem | undefined {
  return extraProblems.find((p) => p.id === id) ?? ALL_OA_PROBLEMS.find((p) => p.id === id)
}
