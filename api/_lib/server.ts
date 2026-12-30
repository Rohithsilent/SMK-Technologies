import { timingSafeEqual } from "node:crypto"
import { cert, getApps, initializeApp, type App } from "firebase-admin/app"
import { getAuth, type Auth, type DecodedIdToken } from "firebase-admin/auth"
import { getFirestore, type Firestore } from "firebase-admin/firestore"

export interface ApiRequest {
  method?: string
  url?: string
  query?: Record<string, string | string[] | undefined>
  headers?: Record<string, string | string[] | undefined>
  body?: unknown
  socket?: { remoteAddress?: string }
}

export interface ApiResponse {
  status: (code: number) => ApiResponse
  json: (payload: unknown) => void
  setHeader: (name: string, value: string) => void
}

export const DEFAULT_DATABASE_ID =
  process.env.FIREBASE_DATABASE_ID ||
  process.env.VITE_FIREBASE_DATABASE_ID ||
  "ai-studio-smktechnologies-a002a4ed-1b93-4345-b4de-fcc09573c00b"

export const BOOTSTRAP_ADMIN_EMAIL = "shailajapullola@gmail.com"

let cachedApp: App | null | undefined

function getAdminApp(): App | null {
  if (cachedApp !== undefined) return cachedApp
  if (getApps().length > 0) {
    cachedApp = getApps()[0]
    return cachedApp
  }
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (!rawJson) {
    cachedApp = null
    return null
  }
  try {
    const parsed = JSON.parse(rawJson) as {
      project_id?: string
      client_email?: string
      private_key?: string
    }
    if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
      cachedApp = null
      return null
    }
    cachedApp = initializeApp({
      credential: cert({
        projectId: parsed.project_id,
        clientEmail: parsed.client_email,
        privateKey: parsed.private_key.replace(/\\n/g, "\n"),
      }),
      projectId: parsed.project_id,
    })
    return cachedApp
  } catch {
    cachedApp = null
    return null
  }
}

export function getAdminServices(): { auth: Auth; db: Firestore } | null {
  const app = getAdminApp()
  if (!app) return null
  return {
    auth: getAuth(app),
    db: getFirestore(app, DEFAULT_DATABASE_ID),
  }
}

export function getHeader(req: ApiRequest, name: string): string {
  const target = name.toLowerCase()
  const headers = req.headers ?? {}
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) {
      if (Array.isArray(value)) return value[0] ?? ""
      return value ?? ""
    }
  }
  return ""
}

export function getClientIp(req: ApiRequest): string {
  const fwd = getHeader(req, "x-forwarded-for")
  if (fwd) {
    const first = fwd.split(",")[0]?.trim()
    if (first) return first.slice(0, 64)
  }
  const realIp = getHeader(req, "x-real-ip").trim()
  if (realIp) return realIp.slice(0, 64)
  return req.socket?.remoteAddress?.slice(0, 64) || "unknown"
}

export function isAllowedOrigin(req: ApiRequest): boolean {
  const origin = getHeader(req, "origin")
  if (!origin) return true
  const host = getHeader(req, "host")
  const forwardedHost = getHeader(req, "x-forwarded-host").split(",")[0]?.trim()
  try {
    const parsedOrigin = new URL(origin)
    if (host && parsedOrigin.host === host) return true
    if (forwardedHost && parsedOrigin.host === forwardedHost) return true
    if (
      parsedOrigin.hostname === "localhost" ||
      parsedOrigin.hostname === "127.0.0.1"
    ) {
      return true
    }
    const configured = (process.env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    return configured.includes(parsedOrigin.origin)
  } catch {
    return false
  }
}

interface Bucket {
  count: number
  resetAt: number
}

// Per-instance fixed-window limiter suitable for pilot traffic.
// For multi-region/high-scale SaaS, swap with Upstash Redis / Vercel KV.
const rateBuckets = new Map<string, Bucket>()

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.resetAt <= now) rateBuckets.delete(k)
    }
  }
  const existing = rateBuckets.get(key)
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, retryAfterSec: Math.ceil(windowMs / 1000) }
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }
  existing.count += 1
  return {
    allowed: true,
    retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  }
}

export function applyStandardHeaders(res: ApiResponse): void {
  res.setHeader("Cache-Control", "no-store")
  res.setHeader("X-Content-Type-Options", "nosniff")
}

export async function requireVerifiedAuth(
  req: ApiRequest,
  res: ApiResponse,
  options: { requireEmailVerified?: boolean } = {},
): Promise<{ decoded: DecodedIdToken; db: Firestore } | null> {
  const admin = getAdminServices()
  if (!admin) {
    res.status(503).json({
      error: "Server authentication is not configured yet (set FIREBASE_SERVICE_ACCOUNT_JSON).",
      code: "admin_not_configured",
    })
    return null
  }
  const authHeader = getHeader(req, "authorization")
  const match = authHeader.match(/^Bearer\s+(.+)$/i)
  if (!match) {
    res.status(401).json({ error: "Sign in required.", code: "unauthenticated" })
    return null
  }
  try {
    const decoded = await admin.auth.verifyIdToken(match[1])
    if (options.requireEmailVerified && !decoded.email_verified) {
      res.status(403).json({
        error: "Verify your email address before performing this action.",
        code: "email_not_verified",
      })
      return null
    }
    return { decoded, db: admin.db }
  } catch {
    res.status(401).json({ error: "Invalid or expired session token.", code: "invalid_token" })
    return null
  }
}

export function isValidIdentifier(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(value)
}

export function isValidDocId(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(value)
}

export function extractLeetCodeSlugServer(input: string): string {
  const raw = input.trim().toLowerCase()
  const urlMatch = raw.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i)
  const candidate = urlMatch ? urlMatch[1] : raw
  return candidate.replace(/[^a-z0-9-]/g, "").replace(/^-+|-+$/g, "")
}

export function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8")
  const bufB = Buffer.from(b, "utf8")
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 10000,
): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

export function makeLeetCodeVerificationCodeServer(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6) || "1042AB"
  return `SMK-${clean}`
}
