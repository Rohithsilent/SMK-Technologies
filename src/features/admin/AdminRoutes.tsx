import { Route, Routes, useNavigate } from "react-router-dom"
import { AccountProfileView } from "@/components/AccountProfileView"
import { useAuth } from "@/context/AuthContext"
import { AdminDashboardPage } from "@/features/admin/AdminDashboardPage"
import { AdminDataProvider, useAdminData } from "@/features/admin/AdminDataContext"
import { AdminShell } from "@/features/admin/AdminShell"

function AdminProfileRoute() {
  const navigate = useNavigate()
  const { isBootstrapAdmin, logout } = useAuth()
  const { colleges, cohorts, enquiries } = useAdminData()

  return (
    <AdminShell activePath="/admin/profile" title="Profile" onNavigate={(href) => navigate(href)}>
      <AccountProfileView
        roleLabel={isBootstrapAdmin ? "Bootstrap admin" : "Platform admin"}
        kpis={[
          { label: "Colleges", value: String(colleges.length) },
          { label: "Cohorts", value: String(cohorts.length), tone: "blue" },
          { label: "Enquiries", value: String(enquiries.length), tone: "accent" },
        ]}
        onSignOut={() => void logout().then(() => navigate("/login"))}
      />
    </AdminShell>
  )
}

export default function AdminRoutes() {
  return (
    <AdminDataProvider>
      <Routes>
        <Route index element={<AdminDashboardPage />} />
        <Route path="colleges" element={<AdminDashboardPage />} />
        <Route path="cohorts" element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminDashboardPage />} />
        <Route path="enquiries" element={<AdminDashboardPage />} />
        <Route path="profile" element={<AdminProfileRoute />} />
        <Route path="*" element={<AdminDashboardPage />} />
      </Routes>
    </AdminDataProvider>
  )
}
