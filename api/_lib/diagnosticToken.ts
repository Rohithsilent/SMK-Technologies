// Stateless HMAC-SHA256 token signer/verifier for adaptive diagnostic sessions & guest claims.
// Fails closed in production if DIAGNOSTIC_SESSION_SECRET is missing.

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import type { IrtResponse, IrtSlug, IrtTier, IrtYear } from "./diagnosticIrt.js"
import type { DebugLang } from "./diagnosticDebugPool.js"

const GLOBAL_KEY = "__smkDiagDevSecret"

function getSecret(): string {
  const configured = process.env.DIAGNOSTIC_SESSION_SECRET?.trim()
  if (configured && configured.length >= 16) return configured
  const isProd = process.env.VERCEL === "1" || process.env.NODE_ENV === "production"
  if (isProd) {
    throw new Error("DIAGNOSTIC_SESSION_SECRET is not configured.")
  }
  const g = globalThis as Record<string, unknown>
  if (typeof g[GLOBAL_KEY] !== "string") {
    g[GLOBAL_KEY] = randomBytes(32).toString("hex")
    console.warn(
      "[diagnostic] DIAGNOSTIC_SESSION_SECRET not set — using ephemeral in-memory dev secret.",
    )
  }
  return g[GLOBAL_KEY] as string
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")
}

function base64UrlDecode(input: string): string {
  const padLen = (4 - (input.length % 4)) % 4
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLen)
  return Buffer.from(padded, "base64").toString("utf8")
}

function signPayload(encoded: string): string {
  return createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")
}

export function signToken<T extends object>(payload: T): string {
  const encoded = base64UrlEncode(JSON.stringify(payload))
  const sig = signPayload(encoded)
  return `${encoded}.${sig}`
}

export function verifyToken<T extends { exp: number }>(token: unknown): T | null {
  if (typeof token !== "string") return null
  const parts = token.split(".")
  if (parts.length !== 2) return null
  const [encoded, sig] = parts
  if (!encoded || !sig) return null
  let expectedSig: string
  try {
    expectedSig = signPayload(encoded)
  } catch {
    return null
  }
  const a = Buffer.from(sig, "utf8")
  const b = Buffer.from(expectedSig, "utf8")
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as T
    if (!parsed || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export type SessionKind = "full" | "focus" | "axis"

export interface DiagnosticSessionPayload {
  kind: "diag_session"
  sid: string
  uid: string | null
  mode: "official" | "practice"
  sessionKind?: SessionKind
  focusAxes?: Array<
    "problemSolving" | "complexityIntuition" | "codeTracing" | "stackCoreCs" | "liveDebugging"
  >
  questionCount?: number
  priorTheta?: number
  excludedIds?: string[]
  skippedRecentCount?: number
  btechYear: IrtYear
  targetTier: IrtTier
  language: DebugLang
  askedIds: string[]
  selectedOptions: Record<string, string>
  responses: IrtResponse[]
  pendingItemId: string | null
  debugTaskId: string | null
  startedAt: number
  exp: number
}

export interface DiagnosticClaimPayload {
  kind: "diag_claim"
  sid: string
  bankVersion: string
  btechYear: IrtYear
  targetTier: IrtTier
  overallScore: number
  ciMargin: number
  theta: number
  se: number
  readinessBand: "Foundation" | "Assessment-Ready" | "Product-Ready"
  estimatedWeeks: number
  questionCount: number
  problemSolving: number
  complexityIntuition: number
  codeTracing: number
  liveDebugging: number
  stackReadiness: number
  recommendedSlug: IrtSlug
  recommendedStageId: string
  exp: number
}

export const COOLDOWN_MS = 24 * 60 * 60 * 1000
export const SESSION_TTL_MS = 2 * 60 * 60 * 1000
export const OBJECTIVE_QUESTION_COUNT = 11
export const TOTAL_STEPS = OBJECTIVE_QUESTION_COUNT + 1

export function getTimestampMillis(ts: unknown): number {
  if (!ts) return 0
  if (typeof ts === "number") return ts
  if (ts instanceof Date) return ts.getTime()
  if (typeof ts === "object") {
    if ("toMillis" in ts && typeof (ts as { toMillis: () => number }).toMillis === "function") {
      return (ts as { toMillis: () => number }).toMillis()
    }
    if ("seconds" in ts && typeof (ts as { seconds: number }).seconds === "number") {
      return (ts as { seconds: number }).seconds * 1000
    }
  }
  return 0
}
