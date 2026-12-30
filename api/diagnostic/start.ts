// POST /api/diagnostic/start
// Starts a hybrid-adaptive diagnostic session with HMAC-signed stateless state.
// Honors 24h cooldown for signed-in official attempts (falls back to Practice Mode).

import { randomUUID } from "node:crypto"
import { SERVER_DIAGNOSTIC_BANK } from "../_lib/diagnosticBank.js"
import { countAxes, selectNextItem, type IrtTier, type IrtYear } from "../_lib/diagnosticIrt.js"
import type { DebugLang } from "../_lib/diagnosticDebugPool.js"
import {
  COOLDOWN_MS,
  getTimestampMillis,
  SESSION_TTL_MS,
  signToken,
  TOTAL_STEPS,
  type DiagnosticSessionPayload,
} from "../_lib/diagnosticToken.js"
import {
  applyStandardHeaders,
  checkRateLimit,
  getAdminServices,
  getClientIp,
  getHeader,
  isAllowedOrigin,
  type ApiRequest,
  type ApiResponse,
} from "../_lib/server.js"

const VALID_YEARS = new Set<IrtYear>(["2nd Year", "3rd Year", "Final Year"])
const VALID_TIERS = new Set<IrtTier>([
  "Service / Mass Recruiter",
  "Product Startup / Engineering",
  "Full-Stack / AI Role",
])
const VALID_LANGS = new Set<DebugLang>(["python", "javascript", "cpp", "java"])

export default async function handler(req: ApiRequest, res: ApiResponse) {
  applyStandardHeaders(res)
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" })
    return
  }
  if (!isAllowedOrigin(req)) {
    res.status(403).json({ error: "Origin not allowed." })
    return
  }

  const rate = checkRateLimit(`diag-start:${getClientIp(req)}`, 25, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many diagnostic starts. Try again shortly." })
    return
  }

  const body = (req.body ?? {}) as {
    btechYear?: string
    targetTier?: string
    language?: string
  }
  const btechYear: IrtYear = VALID_YEARS.has(body.btechYear as IrtYear)
    ? (body.btechYear as IrtYear)
    : "3rd Year"
  const targetTier: IrtTier = VALID_TIERS.has(body.targetTier as IrtTier)
    ? (body.targetTier as IrtTier)
    : "Product Startup / Engineering"
  const language: DebugLang = VALID_LANGS.has(body.language as DebugLang)
    ? (body.language as DebugLang)
    : "python"

  let uid: string | null = null
  let mode: "official" | "practice" = "practice"
  let nextOfficialAt: string | null = null
  let practiceReason: "guest" | "admin_not_configured" | "unverified_email" | "cooldown" | "auth_error" | null =
    "guest"

  const admin = getAdminServices()
  const authHeader = getHeader(req, "authorization")
  const bearer = authHeader.match(/^Bearer\s+(.+)$/i)?.[1]

  if (bearer && !admin) {
    practiceReason = "admin_not_configured"
    console.warn("[diagnostic/start] FIREBASE_SERVICE_ACCOUNT_JSON missing — cannot save official attempt.")
  } else if (admin && bearer) {
    try {
      const decoded = await admin.auth.verifyIdToken(bearer)
      if (!decoded.email_verified) {
        practiceReason = "unverified_email"
      } else {
        uid = decoded.uid
        const snap = await admin.db
          .collection("diagnostic_attempts")
          .where("userId", "==", uid)
          .get()
        let latestMs = 0
        for (const doc of snap.docs) {
          const data = doc.data()
          if (data.mode === "practice") continue
          const ms = getTimestampMillis(data.createdAt)
          if (ms > latestMs) latestMs = ms
        }
        if (latestMs > 0 && Date.now() - latestMs < COOLDOWN_MS) {
          mode = "practice"
          practiceReason = "cooldown"
          nextOfficialAt = new Date(latestMs + COOLDOWN_MS).toISOString()
        } else {
          mode = "official"
          practiceReason = null
        }
      }
    } catch (err) {
      practiceReason = "auth_error"
      console.warn("[diagnostic/start] verifyIdToken failed:", err instanceof Error ? err.message : err)
    }
  }

  const firstItem = selectNextItem(SERVER_DIAGNOSTIC_BANK, [], [], targetTier, 0)
  if (!firstItem) {
    res.status(500).json({ error: "Diagnostic bank unavailable." })
    return
  }

  const now = Date.now()
  const payload: DiagnosticSessionPayload = {
    kind: "diag_session",
    sid: randomUUID(),
    uid,
    mode,
    btechYear,
    targetTier,
    language,
    askedIds: [firstItem.id],
    selectedOptions: {},
    responses: [],
    pendingItemId: firstItem.id,
    debugTaskId: null,
    startedAt: now,
    exp: now + SESSION_TTL_MS,
  }

  let sessionToken: string
  try {
    sessionToken = signToken(payload)
  } catch {
    res.status(500).json({ error: "Diagnostic signing secret is not configured." })
    return
  }

  res.status(200).json({
    sessionToken,
    mode,
    practiceReason,
    nextOfficialAt,
    totalSteps: TOTAL_STEPS,
    stepIndex: 0,
    axisCounts: countAxes([]),
    item: {
      kind: "objective",
      id: firstItem.id,
      axis: firstItem.axis,
      format: firstItem.format,
      difficulty: firstItem.difficulty,
      prompt: firstItem.prompt,
      codeSnippet: firstItem.codeSnippet,
      options: firstItem.options,
      trackTag: firstItem.trackTag,
    },
  })
}
