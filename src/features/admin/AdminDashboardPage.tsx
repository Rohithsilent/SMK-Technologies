import { useState, type FormEvent } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  Award,
  Building2,
  Inbox,
  KeyRound,
  Layers,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react"
import { EmptyState, InfoTip } from "@/components/ui/visual-primitives"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { useAdminData } from "@/features/admin/AdminDataContext"
import { AdminShell } from "@/features/admin/AdminShell"
import type { BtechYear } from "@/lib/diagnosticEngine"
import type { UserRole } from "@/types/lms"

export function AdminDashboardPage() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { isBootstrapAdmin } = useAuth()
  const {
    colleges,
    cohorts,
    managedUsers,
    enquiries,
    cohortTelemetry,
    certificatesCount,
    pendingProjectsCount,
    createCollege,
    deleteCollege,
    createCohort,
    toggleCohortActive,
    deleteCohort,
    assignUserRole,
  } = useAdminData()

  const activeSection = pathname.startsWith("/admin/colleges")
    ? "colleges"
    : pathname.startsWith("/admin/cohorts")
      ? "cohorts"
      : pathname.startsWith("/admin/users")
        ? "users"
        : pathname.startsWith("/admin/enquiries")
          ? "enquiries"
          : "overview"

  const [notice, setNotice] = useState("")
  const [collegeName, setCollegeName] = useState("")
  const [collegeCity, setCollegeCity] = useState("")

  const [selectedCollegeId, setSelectedCollegeId] = useState("")
  const [cohortName, setCohortName] = useState("")
  const [cohortYear, setCohortYear] = useState<BtechYear>("3rd Year")
  const [inviteCode, setInviteCode] = useState("")

  const [roleTargetUid, setRoleTargetUid] = useState("")
  const [roleSelection, setRoleSelection] = useState<UserRole>("tpo")
  const [roleCollegeId, setRoleCollegeId] = useState("")

  const effectiveSelectedCollegeId = selectedCollegeId || colleges[0]?.id || ""
  const effectiveRoleCollegeId = roleCollegeId || colleges[0]?.id || ""

  function flash(msg: string) {
    setNotice(msg)
    window.setTimeout(() => setNotice(""), 3500)
  }

  async function handleAddCollege(e: FormEvent) {
    e.preventDefault()
    if (collegeName.trim().length < 2 || collegeCity.trim().length < 2) {
      flash("Enter a college name and city (at least 2 characters each).")
      return
    }
    try {
      await createCollege(collegeName, collegeCity)
      setCollegeName("")
      setCollegeCity("")
      flash("Partner college registered.")
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not register college.")
    }
  }

  async function handleAddCohort(e: FormEvent) {
    e.preventDefault()
    const col = colleges.find((c) => c.id === effectiveSelectedCollegeId) ?? colleges[0]
    const cleanCode = inviteCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "")
    if (!col || cohortName.trim().length < 2 || cleanCode.length < 4) {
      flash("Select a college, enter a batch name, and use a 4+ char invite code.")
      return
    }
    try {
      await createCohort({
        collegeId: col.id,
        collegeName: col.name,
        name: cohortName,
        targetYear: cohortYear,
        inviteCode: cleanCode,
      })
      setCohortName("")
      setInviteCode("")
      flash("Cohort created with active student invite code.")
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not create cohort.")
    }
  }

  async function handleAssignRole(e: FormEvent) {
    e.preventDefault()
    if (!roleTargetUid.trim()) return
    try {
      await assignUserRole({
        targetUid: roleTargetUid.trim(),
        role: roleSelection,
        collegeId: roleSelection === "tpo" ? effectiveRoleCollegeId : "",
      })
      flash(`Updated role to ${roleSelection.toUpperCase()} for ${roleTargetUid.trim()}.`)
      setRoleTargetUid("")
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not update user role.")
    }
  }

  async function handleDeleteCollege(collegeId: string, name: string) {
    const linkedCohorts = cohorts.filter((c) => c.collegeId === collegeId).length
    if (linkedCohorts > 0) {
      flash(`Remove or pause the ${linkedCohorts} cohort(s) linked to ${name} before deleting.`)
      return
    }
    if (!window.confirm(`Delete partner college "${name}"? This cannot be undone.`)) return
    try {
      await deleteCollege(collegeId)
      flash("College removed.")
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not delete college.")
    }
  }

  async function handleDeleteCohort(cohortId: string, name: string) {
    if (!window.confirm(`Delete cohort "${name}"? Enrolled students will lose cohort linkage.`)) return
    try {
      await deleteCohort(cohortId)
      flash("Cohort removed.")
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not delete cohort.")
    }
  }

  const SECTION_TITLES: Record<typeof activeSection, string> = {
    overview: "Overview",
    colleges: "Partner Colleges",
    cohorts: "Cohorts & Codes",
    users: "Users & Roles",
    enquiries: "Campus Enquiries",
  }

  return (
    <AdminShell
      activePath={pathname}
      title={SECTION_TITLES[activeSection]}
      onNavigate={(href) => navigate(href)}
    >
      {notice && (
        <div
          className="mb-4 border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 font-mono text-sm text-[var(--success-ink)]"
          role="status"
        >
          {notice}
        </div>
      )}

      {activeSection === "overview" && (
        <div className="grid gap-5">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="editorial-panel border p-5">
              <p className="flex items-center gap-1.5 font-mono text-[13px] text-muted-foreground">
                <Building2 className="size-3.5 text-path-accent" aria-hidden="true" />
                Colleges
              </p>
              <p className="mt-2 font-display text-4xl text-foreground tabular-nums">
                {colleges.length}
              </p>
            </div>
            <div className="editorial-panel border p-5">
              <p className="flex items-center gap-1.5 font-mono text-[13px] text-muted-foreground">
                <Layers className="size-3.5 text-path-accent" aria-hidden="true" />
                Active Cohorts
              </p>
              <p className="mt-2 font-display text-4xl text-foreground tabular-nums">
                {cohorts.filter((c) => c.active).length}
              </p>
            </div>
            <div className="editorial-panel border p-5">
              <p className="flex items-center gap-1.5 font-mono text-[13px] text-muted-foreground">
                <Users className="size-3.5 text-[var(--success-ink)]" aria-hidden="true" />
                Enrolled Students
              </p>
              <p className="mt-2 font-display text-4xl text-foreground tabular-nums">
                {cohortTelemetry.length}
              </p>
            </div>
            <div className="editorial-panel border p-5">
              <p className="flex items-center gap-1.5 font-mono text-[13px] text-muted-foreground">
                <Award className="size-3.5 text-[var(--svg-blue-ink)]" aria-hidden="true" />
                Certificates
              </p>
              <p className="mt-2 font-display text-4xl text-foreground tabular-nums">
                {certificatesCount}
              </p>
            </div>
            <div className="editorial-panel border p-5">
              <p className="flex items-center gap-1.5 font-mono text-[13px] text-muted-foreground">
                <Inbox className="size-3.5 text-path-accent" aria-hidden="true" />
                Enquiries
              </p>
              <p className="mt-2 font-display text-4xl text-foreground tabular-nums">
                {enquiries.length}
              </p>
            </div>
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            <div className="editorial-panel border p-6">
              <p className="font-mono text-[13px] font-semibold text-path-accent">
                Governance Operations
              </p>
              <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">Quick Actions</h2>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {[
                  { label: "Register Partner College", href: "/admin/colleges" },
                  { label: "Issue Cohort Invite Code", href: "/admin/cohorts" },
                  { label: "Assign TPO / Mentor Roles", href: "/admin/users" },
                  { label: "Review Campus Enquiries", href: "/admin/enquiries" },
                ].map((action) => (
                  <button
                    key={action.href}
                    type="button"
                    onClick={() => navigate(action.href)}
                    className="border border-border/80 bg-background/50 px-4 py-3 text-left text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-path-accent cursor-pointer"
                  >
                    {action.label} →
                  </button>
                ))}
              </div>
            </div>

            <div className="editorial-panel border p-6">
              <p className="font-mono text-[13px] font-semibold text-path-accent">
                Operational Health
              </p>
              <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">Role Separation Status</h2>
              <ul className="mt-4 grid gap-2 text-sm text-foreground/90">
                <li className="flex items-center justify-between border-b border-border/60 pb-2">
                  <span>Pending Capstones (Mentor Queue)</span>
                  <span className="font-mono font-semibold text-path-accent">{pendingProjectsCount}</span>
                </li>
                <li className="flex items-center justify-between border-b border-border/60 pb-2">
                  <span>Registered Users (Bootstrap View)</span>
                  <span className="font-mono font-semibold">{isBootstrapAdmin ? managedUsers.length : "Restricted"}</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Strict RBAC Route Isolation</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[var(--success-ink)]">
                    <ShieldCheck className="size-3.5" aria-hidden="true" /> ACTIVE
                  </span>
                </li>
              </ul>
            </div>
          </section>
        </div>
      )}

      {activeSection === "colleges" && (
        <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
          <section className="editorial-panel border p-6">
            <p className="font-mono text-[13px] font-semibold text-path-accent">
              Partner Institutions
            </p>
            <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">Register College</h2>
            <form onSubmit={(e) => void handleAddCollege(e)} className="mt-4 grid gap-3">
              <input
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="College name (e.g. CBIT)"
                className="form-control py-2 text-sm"
                required
              />
              <input
                value={collegeCity}
                onChange={(e) => setCollegeCity(e.target.value)}
                placeholder="City (e.g. Hyderabad)"
                className="form-control py-2 text-sm"
                required
              />
              <Button type="submit" size="sm" className="cursor-pointer justify-self-start">
                <Plus className="size-3.5" aria-hidden="true" /> Register College
              </Button>
            </form>
          </section>

          <section className="editorial-panel border p-6">
            <p className="font-mono text-[13px] font-semibold text-path-accent">
              Institutional Directory ({colleges.length})
            </p>
            <div className="mt-4 grid gap-2.5">
              {colleges.length === 0 ? (
                <p className="text-sm text-muted-foreground">No partner colleges registered yet.</p>
              ) : (
                colleges.map((col) => (
                  <div
                    key={col.id}
                    className="flex items-center justify-between gap-3 border border-border/80 bg-background/50 px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{col.name}</p>
                      <p className="font-mono text-[13px] text-muted-foreground">
                        {col.city} · ID: {col.id}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCollege(col.id, col.name)}
                      className="inline-flex items-center gap-1 rounded-[3px] border border-border px-2.5 py-1 text-[13px] text-muted-foreground hover:border-accent hover:text-path-accent cursor-pointer"
                    >
                      <Trash2 className="size-3" aria-hidden="true" /> Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {activeSection === "cohorts" && (
        <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
          <section className="editorial-panel border p-6">
            <p className="font-mono text-[13px] font-semibold text-path-accent">
              Batch Setup
            </p>
            <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">Create Cohort &amp; Invite Code</h2>
            <form onSubmit={(e) => void handleAddCohort(e)} className="mt-4 grid gap-3">
              <select
                value={effectiveSelectedCollegeId}
                onChange={(e) => setSelectedCollegeId(e.target.value)}
                aria-label="Partner college for cohort"
                className="form-control py-2 text-sm"
                required
              >
                {colleges.length === 0 ? (
                  <option value="">Register a college first</option>
                ) : (
                  colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))
                )}
              </select>
              <input
                value={cohortName}
                onChange={(e) => setCohortName(e.target.value)}
                placeholder="Batch name (e.g. 3rd Year CSE Placement Batch)"
                className="form-control py-2 text-sm"
                required
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={cohortYear}
                  onChange={(e) => setCohortYear(e.target.value as BtechYear)}
                  className="form-control py-2 text-sm"
                >
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="Final Year">Final Year</option>
                </select>
                <input
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="SMK-CSE-2026"
                  className="form-control py-2 font-mono text-sm uppercase"
                  required
                />
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={colleges.length === 0}
                className="cursor-pointer justify-self-start"
              >
                <Plus className="size-3.5" aria-hidden="true" /> Create Cohort
              </Button>
            </form>
          </section>

          <section className="editorial-panel border p-6">
            <p className="font-mono text-[13px] font-semibold text-path-accent">
              Cohorts Directory ({cohorts.length})
            </p>
            <div className="mt-4 grid gap-2.5">
              {cohorts.length === 0 ? (
                <p className="text-sm text-muted-foreground">No cohorts created yet.</p>
              ) : (
                cohorts.map((coh) => (
                  <div
                    key={coh.id}
                    className="flex flex-wrap items-center justify-between gap-3 border border-border/80 bg-background/50 px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{coh.name}</p>
                      <p className="font-mono text-[13px] text-muted-foreground">
                        {coh.collegeName} · {coh.targetYear} · Code:{" "}
                        <strong className="text-path-accent">{coh.inviteCode}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleCohortActive(coh.id, !coh.active)}
                        className={`rounded-[3px] border px-2.5 py-1 font-mono text-xs cursor-pointer ${
                          coh.active
                            ? "border-emerald-500/40 text-[var(--success-ink)]"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {coh.active ? "ACTIVE" : "PAUSED"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCohort(coh.id, coh.name)}
                        aria-label={`Delete cohort ${coh.name}`}
                        className="rounded-[3px] border border-border px-2 py-1 text-muted-foreground hover:border-accent hover:text-path-accent cursor-pointer"
                      >
                        <Trash2 className="size-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {activeSection === "users" && (
        <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
          <section className="editorial-panel border p-5">
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-path-accent" aria-hidden="true" />
              <h2 className="font-display text-[28px] sm:text-3xl text-foreground">Assign Role</h2>
              <InfoTip label="Access policy">
                Role elevation and full user listing require the bootstrap administrator account per Firestore security rules.
              </InfoTip>
            </div>
            {!isBootstrapAdmin ? (
              <EmptyState
                icon={KeyRound}
                title="Bootstrap admin required"
                className="mt-4 py-5"
              />
            ) : (
              <form onSubmit={(e) => void handleAssignRole(e)} className="mt-4 grid gap-3">
                <input
                  value={roleTargetUid}
                  onChange={(e) => setRoleTargetUid(e.target.value)}
                  placeholder="Firebase UID (click a user on the right)"
                  className="form-control py-2 font-mono text-sm"
                  required
                />
                <select
                  value={roleSelection}
                  onChange={(e) => setRoleSelection(e.target.value as UserRole)}
                  className="form-control py-2 text-sm"
                >
                  <option value="student">student</option>
                  <option value="tpo">tpo</option>
                  <option value="mentor">mentor</option>
                  <option value="admin">admin</option>
                </select>
                {roleSelection === "tpo" && (
                  <select
                    value={roleCollegeId}
                    onChange={(e) => setRoleCollegeId(e.target.value)}
                    className="form-control py-2 text-sm"
                    required
                  >
                    <option value="">Select Assigned College...</option>
                    {colleges.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
                <Button type="submit" size="sm" className="cursor-pointer justify-self-start">
                  Save Role Assignment
                </Button>
              </form>
            )}
          </section>

          <section className="editorial-panel border p-5">
            <p className="text-sm font-medium text-path-accent">
              Accounts ({managedUsers.length})
            </p>
            {!isBootstrapAdmin ? (
              <EmptyState
                icon={KeyRound}
                title="Restricted view"
                help="Sign in with the bootstrap admin account to browse all registered users."
                className="mt-3 py-5"
              />
            ) : managedUsers.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No registered users loaded yet.</p>
            ) : (
              <div className="mt-4 grid max-h-[28rem] gap-2 overflow-y-auto">
                {managedUsers.map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => {
                      setRoleTargetUid(u.uid)
                      setRoleSelection(u.role)
                      if (u.collegeId) setRoleCollegeId(u.collegeId)
                    }}
                    className="flex items-center justify-between gap-2 border border-border/80 bg-background/50 px-3.5 py-2.5 text-left text-sm transition-colors hover:border-accent cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">{u.fullName}</p>
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        {u.email} · {u.uid}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold uppercase text-path-accent">
                      {u.role}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeSection === "enquiries" && (
        <section className="editorial-panel border p-6">
          <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-path-accent">
            <Inbox className="size-3.5" aria-hidden="true" />
            Inbound Leads ({enquiries.length})
          </div>
          <h2 className="mt-1 font-display text-[28px] sm:text-3xl text-foreground">Campus Enquiries</h2>
          {!isBootstrapAdmin ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Enquiry listing requires bootstrap admin permissions per Firestore security rules.
            </p>
          ) : enquiries.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No campus enquiries received yet.</p>
          ) : (
            <div className="mt-4 grid gap-3">
              {enquiries.map((enq) => (
                <div key={enq.id} className="border border-border/80 bg-background/50 p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-foreground">
                      {enq.name}{" "}
                      <span className="font-mono font-normal text-muted-foreground">
                        ({enq.email})
                      </span>
                    </p>
                    <span className="font-mono text-xs uppercase text-path-accent">
                      {enq.interest} · {enq.batchYear}
                    </span>
                  </div>
                  {enq.note && <p className="mt-2 leading-6 text-foreground/90">{enq.note}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </AdminShell>
  )
}
