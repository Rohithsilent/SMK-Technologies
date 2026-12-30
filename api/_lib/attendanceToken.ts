import { createHmac, createHash, randomBytes } from "node:crypto"

export const ROTATION_WINDOW_MS = 20_000
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const CODE_LENGTH = 6

export function generateTotpSecret(): string {
  return randomBytes(32).toString("hex")
}

export function currentRotationStep(nowMs = Date.now()): {
  step: number
  expiresAtMs: number
  expiresInMs: number
} {
  const step = Math.floor(nowMs / ROTATION_WINDOW_MS)
  const expiresAtMs = (step + 1) * ROTATION_WINDOW_MS
  return { step, expiresAtMs, expiresInMs: Math.max(0, expiresAtMs - nowMs) }
}

export function deriveRotatingCode(secret: string, step: number): string {
  const digest = createHmac("sha256", secret).update(String(step)).digest()
  let out = ""
  for (let i = 0; i < CODE_LENGTH; i++) {
    out += CODE_ALPHABET[digest[i]! % CODE_ALPHABET.length]
  }
  return out
}

function timingSafeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

/**
 * Accepts the current 20-second window and the immediately preceding window
 * so legitimate students with slow mobile networks do not get rejected mid-rotation.
 */
export function verifyRotatingCode(
  secret: string,
  candidate: string,
  nowMs = Date.now(),
): boolean {
  const clean = candidate.trim().toUpperCase().replace(/[^A-Z0-9]/g, "")
  if (!secret || clean.length !== CODE_LENGTH) return false
  const { step } = currentRotationStep(nowMs)
  const current = deriveRotatingCode(secret, step)
  const previous = deriveRotatingCode(secret, step - 1)
  return timingSafeStringEqual(clean, current) || timingSafeStringEqual(clean, previous)
}

export function hashDeviceToken(sessionId: string, deviceId: string): string {
  return createHash("sha256")
    .update(`${sessionId}:${deviceId.trim()}`)
    .digest("hex")
    .slice(0, 48)
}
