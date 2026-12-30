// Consolidated Vercel Serverless Function for /api/attendance/*
// Keeps Vercel Hobby plan deployment under the 12-function limit.

import checkInHandler from "./_lib/handlers/attendance-check-in.js"
import rotatingCodeHandler from "./_lib/handlers/attendance-rotating-code.js"
import { applyStandardHeaders, type ApiRequest, type ApiResponse } from "./_lib/server.js"

function resolveAction(req: ApiRequest): string {
  const q = req.query?.action
  if (typeof q === "string" && q.trim()) return q.trim()
  if (Array.isArray(q) && typeof q[0] === "string" && q[0].trim()) return q[0].trim()
  if (req.url) {
    try {
      const parsed = new URL(req.url, "http://localhost")
      const qp = parsed.searchParams.get("action")
      if (qp) return qp.trim()
      const match = parsed.pathname.match(/\/attendance\/([^/?#]+)/)
      if (match?.[1]) return match[1].trim()
    } catch {
      return ""
    }
  }
  return ""
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const action = resolveAction(req)
  if (action === "check-in") {
    return checkInHandler(req, res)
  }
  if (action === "rotating-code") {
    return rotatingCodeHandler(req, res)
  }
  applyStandardHeaders(res)
  res.status(404).json({ error: `Unknown attendance action: ${action || "none"}` })
}
