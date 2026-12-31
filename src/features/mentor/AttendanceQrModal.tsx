import { useCallback, useEffect, useRef, useState } from "react"
import QRCode from "qrcode"
import { RefreshCw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getAuthIdToken } from "@/lib/firebase"
import type { BatchSessionRecord } from "@/lib/lmsContent"

const ROTATION_WINDOW_MS = 20_000
const RING_RADIUS = 24
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

interface AttendanceQrModalProps {
  session: BatchSessionRecord
  livePresentCount: number
  totalStudents: number
  onClose: () => void
}

export function AttendanceQrModal({
  session,
  livePresentCount,
  totalStudents,
  onClose,
}: AttendanceQrModalProps) {
  const [code, setCode] = useState("")
  const [qrDataUrl, setQrDataUrl] = useState("")
  const [secondsLeft, setSecondsLeft] = useState(20)
  const [progress, setProgress] = useState(1)
  const [errorMsg, setErrorMsg] = useState("")
  const [loading, setLoading] = useState(true)

  const expiresAtClientRef = useRef<number>(0)
  const fetchTimerRef = useRef<number | null>(null)

  const fetchNextCode = useCallback(async () => {
    setErrorMsg("")
    const token = await getAuthIdToken()
    if (!token) {
      setErrorMsg("Sign in required to display live QR.")
      setLoading(false)
      return
    }
    try {
      const res = await fetch("/api/attendance/rotating-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ sessionId: session.id }),
      })
      const contentType = res.headers.get("content-type") || ""
      const data = contentType.includes("application/json")
        ? ((await res.json()) as {
            ok?: boolean
            code?: string
            expiresAtMs?: number
            serverNowMs?: number
            error?: string
          })
        : null

      if (!res.ok || !data?.ok || !data.code || !data.expiresAtMs) {
        setErrorMsg(data?.error || "Could not load live rotating code.")
        setLoading(false)
        return
      }

      const serverNow = data.serverNowMs ?? Date.now()
      const remainingMs = Math.max(1000, data.expiresAtMs - serverNow)
      expiresAtClientRef.current = Date.now() + remainingMs

      setCode(data.code)
      const checkInUrl = `${window.location.origin}/portal?checkIn=${encodeURIComponent(session.id)}&c=${encodeURIComponent(data.code)}`
      const url = await QRCode.toDataURL(checkInUrl, {
        width: 340,
        margin: 2,
        errorCorrectionLevel: "M",
        color: { dark: "#020624", light: "#FFFFFF" },
      })
      setQrDataUrl(url)
      setLoading(false)

      if (fetchTimerRef.current) window.clearTimeout(fetchTimerRef.current)
      fetchTimerRef.current = window.setTimeout(() => {
        void fetchNextCode()
      }, remainingMs + 350)
    } catch {
      setErrorMsg("Network error fetching rotating code.")
      setLoading(false)
    }
  }, [session.id])

  useEffect(() => {
    void fetchNextCode()
    const tick = window.setInterval(() => {
      if (!expiresAtClientRef.current) return
      const remaining = Math.max(0, expiresAtClientRef.current - Date.now())
      setSecondsLeft(Math.ceil(remaining / 1000))
      setProgress(Math.min(1, remaining / ROTATION_WINDOW_MS))
    }, 200)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)

    return () => {
      window.clearInterval(tick)
      window.removeEventListener("keydown", onKeyDown)
      if (fetchTimerRef.current) window.clearTimeout(fetchTimerRef.current)
    }
  }, [fetchNextCode, onClose])

  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress)

  return (
    <div
      className="ws-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4 text-foreground backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Live attendance QR for ${session.title}`}
    >
      <div className="ws-modal-panel relative flex w-full max-w-3xl flex-col items-center gap-6 border border-border bg-background p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close projector QR view"
          className="absolute right-4 top-4 inline-flex size-10 items-center justify-center rounded-[4px] border border-border bg-secondary/40 text-muted-foreground hover:border-accent hover:text-foreground cursor-pointer"
        >
          <X className="size-5" aria-hidden="true" />
        </button>

        <div className="text-center">
          <p className="font-mono text-xs text-muted-foreground">{session.sessionDate}</p>
          <h2 className="mt-1 font-display text-3xl text-foreground sm:text-4xl">{session.title}</h2>
        </div>

        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-10">
          <div className="ws-qr-frame flex size-[260px] shrink-0 items-center justify-center border border-border bg-white p-2 shadow-sm sm:size-[290px]">
            {loading ? (
              <span className="font-mono text-sm text-[#020624]">Generating QR...</span>
            ) : errorMsg ? (
              <div className="flex flex-col items-center gap-3 p-4 text-center text-[#020624]">
                <p className="font-mono text-xs text-red-700">{errorMsg}</p>
                <Button type="button" size="sm" onClick={() => void fetchNextCode()} className="cursor-pointer">
                  <RefreshCw className="size-3.5" aria-hidden="true" /> Retry
                </Button>
              </div>
            ) : (
              <img
                key={code}
                src={qrDataUrl}
                alt={`Scan to mark attendance using code ${code}`}
                className="ws-status-enter size-full object-contain"
              />
            )}
          </div>

          <div className="flex flex-col items-center gap-4 text-center sm:items-start sm:text-left">
            <div>
              <p className="font-mono text-xs text-muted-foreground">Live Code</p>
              <p
                key={code || "empty"}
                className={`ws-status-enter mt-1 font-mono text-5xl font-bold tracking-[0.2em] text-foreground tabular-nums sm:text-7xl ${
                  secondsLeft <= 5 && code ? "ws-qr-urgent text-path-accent" : ""
                }`}
              >
                {code || "------"}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <svg width="58" height="58" viewBox="0 0 58 58" className="-rotate-90" aria-hidden="true">
                <circle
                  cx="29"
                  cy="29"
                  r={RING_RADIUS}
                  fill="none"
                  className="stroke-border"
                  strokeWidth="5"
                />
                <circle
                  cx="29"
                  cy="29"
                  r={RING_RADIUS}
                  fill="none"
                  stroke={secondsLeft <= 5 ? "#FA4028" : "#1D8CFF"}
                  strokeWidth="5"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-[stroke-dashoffset] duration-200"
                />
              </svg>
              <div>
                <p className={`font-mono text-xl font-semibold tabular-nums ${secondsLeft <= 5 && code ? "ws-qr-urgent text-path-accent" : "text-foreground"}`}>
                  {secondsLeft}s
                </p>
                <p className="font-mono text-xs text-muted-foreground">auto-rotates every 20s</p>
              </div>
            </div>

            <div className="w-full border border-border bg-secondary/35 px-4 py-3">
              <p className="font-mono text-xs text-muted-foreground">Live Headcount</p>
              <p className="mt-0.5 font-mono text-2xl font-bold text-[var(--success-ink)] tabular-nums">
                {livePresentCount}
                <span className="text-base font-normal text-muted-foreground">
                  {totalStudents > 0 ? ` / ${totalStudents} present` : " present"}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
