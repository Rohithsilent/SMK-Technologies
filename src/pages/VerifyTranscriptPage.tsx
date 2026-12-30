import { useEffect, useState, type FormEvent } from "react"
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore"
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Printer,
  Search,
  ShieldCheck,
} from "lucide-react"
import { ActivityHeatmap } from "@/components/ActivityHeatmap"
import SiteFooter from "@/components/SiteFooter"
import SiteHeader from "@/components/SiteHeader"
import { EmptyState, InfoTip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { auth, db } from "@/lib/firebase"
import type { CertificateRecord } from "@/lib/lmsContent"

const PUBLIC_PROBLEM_TOTALS = { easy: 24, medium: 31, hard: 5 }

interface TranscriptViewModel {
  handle: string
  displayName: string
  btechYear: string
  targetTier: string
  verifiedTopicsCount: number
  oaPassedCount: number
  oaBestRatio: number
  diagnosticOverall: number
  verifiedProjectsCount: number
  leetcodeSolvedCount: number
  dailyActivity: Record<string, number>
  solvedEasy: number
  solvedMedium: number
  solvedHard: number
  totalSubmissions: number
  activeDays: number
  currentStreak: number
  longestStreak: number
}

export default function VerifyTranscriptPage({
  handle,
  onNavigate,
}: {
  handle: string
  onNavigate: (href: string) => void
}) {
  const [loading, setLoading] = useState(Boolean(handle))
  const [transcript, setTranscript] = useState<TranscriptViewModel | null>(null)
  const [matchingCerts, setMatchingCerts] = useState<CertificateRecord[]>([])
  const [copied, setCopied] = useState(false)
  const [lookupInput, setLookupInput] = useState("")
  const [certLookupInput, setCertLookupInput] = useState("")
  const [certLookupBusy, setCertLookupBusy] = useState(false)
  const [verifiedCert, setVerifiedCert] = useState<CertificateRecord | null>(null)
  const [certLookupError, setCertLookupError] = useState("")

  useEffect(() => {
    let active = true
    async function load() {
      const cleanHandle = handle.toLowerCase().replace(/[^a-z0-9-]/g, "")
      if (!cleanHandle) {
        setTranscript(null)
        setMatchingCerts([])
        setLoading(false)
        return
      }
      setLoading(true)
      setTranscript(null)
      setMatchingCerts([])

      if (!db) {
        if (active) setLoading(false)
        return
      }

      try {
        const snap = await Promise.race([
          getDoc(doc(db, "public_transcripts", cleanHandle)),
          new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 4000)),
        ])
        if (active && snap && snap.exists()) {
          const d = snap.data()
          const rawActivity = d.dailyActivity && typeof d.dailyActivity === "object" ? (d.dailyActivity as Record<string, unknown>) : {}
          const dailyActivity: Record<string, number> = {}
          for (const [k, v] of Object.entries(rawActivity)) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && v > 0) {
              dailyActivity[k] = Math.trunc(v)
            }
          }
          setTranscript({
            handle: String(d.handle || cleanHandle),
            displayName: String(d.displayName || "SMK Learner"),
            btechYear: String(d.btechYear || "3rd Year"),
            targetTier: String(d.targetTier || "Product Startup / Engineering"),
            verifiedTopicsCount: Number(d.verifiedTopicsCount || 0),
            oaPassedCount: Number(d.oaPassedCount || 0),
            oaBestRatio: Number(d.oaBestRatio || 0),
            diagnosticOverall: Number(d.diagnosticOverall || 0),
            verifiedProjectsCount: Number(d.verifiedProjectsCount || 0),
            leetcodeSolvedCount: Number(d.leetcodeSolvedCount || 0),
            dailyActivity,
            solvedEasy: Number(d.solvedEasy || 0),
            solvedMedium: Number(d.solvedMedium || 0),
            solvedHard: Number(d.solvedHard || 0),
            totalSubmissions: Number(d.totalSubmissions || 0),
            activeDays: Number(d.activeDays || 0),
            currentStreak: Number(d.currentStreak || 0),
            longestStreak: Number(d.longestStreak || 0),
          })

          // Only query certificates when signed in as owner (by userId) or mentor/admin
          // to avoid guaranteed PERMISSION_DENIED requests on anonymous recruiter loads.
          const currentUser = auth?.currentUser
          const ownerUid = typeof d.userId === "string" ? d.userId : ""
          if (currentUser && ownerUid && currentUser.uid === ownerUid) {
            try {
              const certSnap = await getDocs(
                query(collection(db, "certificates"), where("userId", "==", currentUser.uid)),
              )
              if (active && !certSnap.empty) {
                setMatchingCerts(
                  certSnap.docs.map((c) => ({
                    id: c.id,
                    ...(c.data() as Omit<CertificateRecord, "id">),
                  })),
                )
              }
            } catch {
              // ignore when caller lacks read permission
            }
          }
        }
      } catch {
        // leave transcript null
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [handle])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  function handleLookupSubmit(e: FormEvent) {
    e.preventDefault()
    const next = lookupInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, "")
    if (!next) return
    setLookupInput("")
    onNavigate(`/verify/${next}`)
  }

  async function handleCertLookup(e: FormEvent) {
    e.preventDefault()
    const cleanId = certLookupInput.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "")
    setCertLookupError("")
    setVerifiedCert(null)
    if (!cleanId) return
    if (!db) {
      setCertLookupError("Certificate verification service is not configured.")
      return
    }
    setCertLookupBusy(true)
    try {
      const snap = await getDoc(doc(db, "certificates", cleanId))
      if (snap.exists()) {
        setVerifiedCert({ id: snap.id, ...(snap.data() as Omit<CertificateRecord, "id">) })
      } else {
        setCertLookupError(`Certificate ID ${cleanId} not found.`)
      }
    } catch {
      setCertLookupError("Unable to verify certificate ID.")
    } finally {
      setCertLookupBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <div className="print:hidden">
        <SiteHeader mode="app" activePath="/verify" onNavigate={onNavigate} />
      </div>

      <main className="w-full flex-1 px-3 pt-24 pb-16 sm:px-6 lg:px-8 xl:px-10 print:px-0 print:pt-4">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl leading-none tracking-tight text-foreground sm:text-4xl">
              {transcript ? (
                <>
                  Verified <em className="hero-em not-italic">Transcript</em>
                </>
              ) : (
                "Credential Lookup"
              )}
            </h1>
            <InfoTip label="Verification standard">
              Queries live Firestore records for roadmap checks, timed OAs, and mentor-reviewed capstones. Zero personal email or phone exposure.
            </InfoTip>
          </div>
          {transcript && (
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-border px-3 py-2 text-sm font-medium text-foreground hover:border-accent hover:text-path-accent cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-[var(--success-ink)]" aria-hidden="true" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" aria-hidden="true" /> Copy Share Link
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:bg-[var(--coral-fill)] hover:text-white cursor-pointer"
              >
                <Printer className="size-3.5" aria-hidden="true" /> Print Record
              </button>
            </div>
          )}
        </header>

        <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
          <div className="min-w-0">
            {loading ? (
              <div className="editorial-panel border p-10 text-center font-mono text-sm text-muted-foreground">
                Verifying live SMK credential record for @{handle}...
              </div>
            ) : !handle ? (
              <div className="editorial-panel border p-8">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: "Roadmap", icon: CheckCircle2 },
                    { label: "Timed OA", icon: ShieldCheck },
                    { label: "Capstone", icon: Award },
                    { label: "Cert ID", icon: Search },
                  ].map((item) => {
                    const ItemIcon = item.icon
                    return (
                      <div
                        key={item.label}
                        className="flex flex-col items-center gap-2 border border-border/80 bg-background/50 p-4 text-center"
                      >
                        <ItemIcon className="size-5 text-path-accent" aria-hidden="true" />
                        <span className="text-sm font-medium text-foreground">{item.label}</span>
                      </div>
                    )
                  })}
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-5">
                  <p className="text-sm font-medium text-foreground">
                    Enter handle or certificate ID →
                  </p>
                  <Button
                    type="button"
                    variant="glass"
                    onClick={() => onNavigate("/demo/transcript/arjun-cse26")}
                    className="cursor-pointer"
                  >
                    Sample Transcript <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ) : !transcript ? (
              <EmptyState
                icon={Search}
                title={`No record for @${handle}`}
                help="This page queries live student records only. Preview a sample transcript in the demo hub."
                action={
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onNavigate("/demo/transcript/arjun-cse26")}
                      className="cursor-pointer"
                    >
                      Sample Demo <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="glass"
                      onClick={() => onNavigate("/diagnostic")}
                      className="cursor-pointer"
                    >
                      Diagnostic
                    </Button>
                  </div>
                }
              />
            ) : (
              <article className="editorial-panel border p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/80 pb-5">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--success-ink)]">
                      <ShieldCheck className="size-4" aria-hidden="true" />
                      Verified Live Record
                    </p>
                    <h2 className="mt-2 font-display text-4xl leading-tight text-foreground sm:text-5xl">
                      {transcript.displayName}
                    </h2>
                    <p className="mt-1 font-mono text-sm text-muted-foreground">
                      @{transcript.handle} · {transcript.btechYear} · {transcript.targetTier}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
                  <div className="border border-border/80 bg-background/50 p-4">
                    <p className="text-[13px] font-medium text-muted-foreground">Diagnostic</p>
                    <p className="mt-1.5 font-display text-4xl text-foreground tabular-nums">
                      {transcript.diagnosticOverall}%
                    </p>
                  </div>
                  <div className="border border-border/80 bg-background/50 p-4">
                    <p className="text-[13px] font-medium text-muted-foreground">Verified Topics</p>
                    <p className="mt-1.5 font-display text-4xl text-foreground tabular-nums">
                      {transcript.verifiedTopicsCount}
                    </p>
                  </div>
                  <div className="border border-border/80 bg-background/50 p-4">
                    <p className="text-[13px] font-medium text-muted-foreground">LeetCode</p>
                    <p className="mt-1.5 font-display text-4xl text-foreground tabular-nums">
                      {transcript.leetcodeSolvedCount}
                    </p>
                  </div>
                  <div className="border border-border/80 bg-background/50 p-4">
                    <p className="text-[13px] font-medium text-muted-foreground">Best OA</p>
                    <p className="mt-1.5 font-display text-4xl text-[var(--success-ink)] tabular-nums">
                      {transcript.oaBestRatio}%
                    </p>
                  </div>
                  <div className="border border-border/80 bg-background/50 p-4">
                    <p className="text-[13px] font-medium text-muted-foreground">Capstones</p>
                    <p className="mt-1.5 font-display text-4xl text-foreground tabular-nums">
                      {transcript.verifiedProjectsCount}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <ActivityHeatmap
                    dailyActivity={transcript.dailyActivity}
                    totalSubmissions={transcript.totalSubmissions}
                    activeDays={transcript.activeDays}
                    currentStreak={transcript.currentStreak}
                    longestStreak={transcript.longestStreak}
                    solvedByDifficulty={{
                      easy: transcript.solvedEasy,
                      medium: transcript.solvedMedium,
                      hard: transcript.solvedHard,
                    }}
                    totalByDifficulty={PUBLIC_PROBLEM_TOTALS}
                    compact
                  />
                </div>

                {matchingCerts.length > 0 && (
                  <div className="mt-5 border border-emerald-500/35 bg-emerald-500/5 p-5">
                    <p className="text-sm font-semibold text-[var(--success-ink)]">
                      Issued Certificates
                    </p>
                    <div className={`mt-3 grid gap-2.5 ${matchingCerts.length > 1 ? "sm:grid-cols-2" : ""}`}>
                      {matchingCerts.map((cert) => (
                        <div key={cert.id} className="border border-border/80 bg-background/70 p-3 text-sm">
                          <p className="font-mono text-xs text-[var(--success-ink)]">{cert.id}</p>
                          <p className="mt-0.5 font-semibold text-foreground">{cert.programTitle}</p>
                          <p className="font-mono text-xs text-muted-foreground">{cert.cohortName}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </article>
            )}
          </div>

          <aside
            className={`flex min-w-0 flex-col gap-4 xl:sticky xl:top-24 xl:self-start print:hidden ${
              !handle ? "order-first xl:order-none" : ""
            }`}
          >
            <section className="editorial-panel min-w-0 border p-4 sm:p-5">
              <h3 className="font-display text-[28px] sm:text-3xl text-foreground">
                Verify Record
              </h3>
              <form onSubmit={handleLookupSubmit} className="mt-3 flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    id="verify-handle-lookup"
                    name="handle"
                    aria-label="Student transcript handle"
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    placeholder="Student handle..."
                    className="form-control min-w-0 py-2 pl-9 pr-3 font-mono text-sm"
                  />
                </div>
                <Button type="submit" size="sm" className="shrink-0 cursor-pointer">
                  Lookup
                </Button>
              </form>

              <div className="mt-4 border-t border-border/80 pt-4">
                <p className="text-[13px] font-medium text-muted-foreground">
                  Certificate ID
                </p>
                <form onSubmit={(e) => void handleCertLookup(e)} className="mt-2 flex gap-2">
                  <input
                    id="verify-cert-lookup"
                    name="certId"
                    aria-label="Certificate ID"
                    value={certLookupInput}
                    onChange={(e) => setCertLookupInput(e.target.value)}
                    placeholder="SMK-CERT-..."
                    className="form-control min-w-0 flex-1 py-1.5 font-mono text-sm uppercase"
                  />
                  <Button type="submit" size="sm" variant="glass" disabled={certLookupBusy} className="shrink-0 cursor-pointer">
                    {certLookupBusy ? "..." : "Check"}
                  </Button>
                </form>
                {certLookupError && (
                  <p className="mt-2 font-mono text-[13px] text-path-accent">{certLookupError}</p>
                )}
                {verifiedCert && (
                  <div className="mt-2 border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
                    <p className="font-mono text-xs font-semibold text-[var(--success-ink)]">
                      VALID · {verifiedCert.id}
                    </p>
                    <p className="mt-1 font-semibold text-foreground">{verifiedCert.studentName}</p>
                    <p className="text-muted-foreground">{verifiedCert.programTitle}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {verifiedCert.cohortName}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section className="editorial-panel min-w-0 border p-4 sm:p-5">
              <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                Verification Standard
              </div>
              <ul className="mt-3 grid gap-2.5 text-sm text-foreground/90">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-[var(--success-ink)]" aria-hidden="true" />
                  <span>Graded roadmap checks</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-[var(--success-ink)]" aria-hidden="true" />
                  <span>
                    {transcript
                      ? `${transcript.oaPassedCount} timed OA${transcript.oaPassedCount === 1 ? "" : "s"} passed`
                      : "Server-graded timed OAs"}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-[var(--success-ink)]" aria-hidden="true" />
                  <span>Zero PII exposed</span>
                </li>
              </ul>
            </section>

            <section className="editorial-panel flex items-center justify-between gap-3 border p-4 text-sm">
              <span className="font-medium text-foreground">Need a sample?</span>
              <button
                type="button"
                onClick={() => onNavigate("/demo/transcript/arjun-cse26")}
                className="inline-flex items-center gap-1 font-medium text-path-accent hover:underline cursor-pointer"
              >
                Open Demo <ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </section>
          </aside>
        </div>
      </main>

      <div className="print:hidden">
        <SiteFooter mode="app" onNavigate={onNavigate} />
      </div>
    </div>
  )
}
