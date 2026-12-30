// Vercel Serverless Function: Rate-limited & honeypot-protected public campus enquiry endpoint.

import { randomUUID } from "node:crypto"
import { FieldValue } from "firebase-admin/firestore"
import {
  applyStandardHeaders,
  checkRateLimit,
  getAdminServices,
  getClientIp,
  isAllowedOrigin,
  type ApiRequest,
  type ApiResponse,
} from "./_lib/server.js"

interface EnquiryBody {
  name?: string
  email?: string
  interest?: string
  batchYear?: string
  note?: string
  // Honeypot field — real users leave this empty
  companyWebsite?: string
}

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

  const rate = checkRateLimit(`enq:${getClientIp(req)}`, 5, 10 * 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({
      error: "Too many enquiries sent recently. Please wait a few minutes or email us directly.",
    })
    return
  }

  const body = (req.body ?? {}) as EnquiryBody
  if (typeof body.companyWebsite === "string" && body.companyWebsite.trim().length > 0) {
    // Silent trap for automated spam bots
    res.status(200).json({ ok: true, persisted: false })
    return
  }

  const name = typeof body.name === "string" ? body.name.trim() : ""
  const email = typeof body.email === "string" ? body.email.trim() : ""
  const interest = typeof body.interest === "string" ? body.interest.trim() : ""
  const batchYear = typeof body.batchYear === "string" ? body.batchYear.trim() : "Unspecified"
  const note = typeof body.note === "string" ? body.note.trim() : ""

  if (name.length < 1 || name.length > 100) {
    res.status(400).json({ error: "Please enter a valid name (1–100 characters)." })
    return
  }
  if (email.length < 3 || email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Please enter a valid email address." })
    return
  }
  if (interest.length < 2 || interest.length > 120) {
    res.status(400).json({ error: "Please choose a valid enquiry topic." })
    return
  }
  if (batchYear.length > 40 || note.length > 2000) {
    res.status(400).json({ error: "Enquiry message exceeds maximum allowed length." })
    return
  }

  const admin = getAdminServices()
  if (!admin) {
    res.status(200).json({ ok: true, persisted: false, fallback: "mailto" })
    return
  }

  try {
    const id = `enq-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`
    await admin.db.collection("campus_enquiries").doc(id).set({
      name,
      email,
      interest,
      batchYear,
      note,
      createdAt: FieldValue.serverTimestamp(),
    })
    res.status(201).json({ ok: true, persisted: true, id })
  } catch {
    res.status(500).json({ error: "Could not save enquiry right now. Please use the email draft option." })
  }
}
