// Consolidated Vercel Serverless Function for /api/diagnostic/*
// Keeps Vercel Hobby plan deployment under the 12-function limit.

import answerHandler from "./_lib/handlers/diagnostic-answer.js"
import claimHandler from "./_lib/handlers/diagnostic-claim.js"
import finishHandler from "./_lib/handlers/diagnostic-finish.js"
import startHandler from "./_lib/handlers/diagnostic-start.js"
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
      const match = parsed.pathname.match(/\/diagnostic\/([^/?#]+)/)
      if (match?.[1]) return match[1].trim()
    } catch {
      return ""
    }
  }
  return ""
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const action = resolveAction(req)
  if (action === "start") return startHandler(req, res)
  if (action === "answer") return answerHandler(req, res)
  if (action === "finish") return finishHandler(req, res)
  if (action === "claim") return claimHandler(req, res)
  applyStandardHeaders(res)
  res.status(404).json({ error: `Unknown diagnostic action: ${action || "none"}` })
}
