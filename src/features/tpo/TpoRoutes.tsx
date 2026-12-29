import { Route, Routes, useNavigate } from "react-router-dom"
import { Building2 } from "lucide-react"
import { AccountProfileView } from "@/components/AccountProfileView"
import { useAuth } from "@/context/AuthContext"
import { TpoDashboardPage } from "@/features/tpo/TpoDashboardPage"
import { TpoDataProvider, useTpoData } from "@/features/tpo/TpoDataContext"
import { TpoShell } from "@/features/tpo/TpoShell"

function TpoProfileRoute() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const { college, cohortTelemetry } = useTpoData()
  const avgOa =
    cohortTelemetry.length > 0
      ? `${Math.round(
          cohortTelemetry.reduce((s, x) => s + x.oaBestRatio, 0) / cohortTelemetry.length,
        )}%`
      : "—"

  return (
    <TpoShell activePath="/tpo/profile" title="Profile" onNavigate={(href) => navigate(href)}>
      <AccountProfileView
        roleLabel="College TPO"
        kpis={[
          { label: "Students", value: String(cohortTelemetry.length) },
          { label: "Avg OA", value: avgOa, tone: "blue" },
        ]}
        extraMeta={
          <section className="editorial-panel border p-5">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-path-accent" aria-hidden="true" />
              <h3 className="text-[15px] font-semibold text-foreground">Assigned College</h3>
            </div>
            <p className="mt-2 text-sm text-foreground">
              {college?.name || "Unassigned"}
            </p>
          </section>
        }
        onSignOut={() => void logout().then(() => navigate("/login"))}
      />
    </TpoShell>
  )
}

export default function TpoRoutes() {
  return (
    <TpoDataProvider>
      <Routes>
        <Route index element={<TpoDashboardPage />} />
        <Route path="students" element={<TpoDashboardPage />} />
        <Route path="bottlenecks" element={<TpoDashboardPage />} />
        <Route path="reports" element={<TpoDashboardPage />} />
        <Route path="profile" element={<TpoProfileRoute />} />
        <Route path="*" element={<TpoDashboardPage />} />
      </Routes>
    </TpoDataProvider>
  )
}
