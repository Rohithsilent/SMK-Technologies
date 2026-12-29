import { Route, Routes, useNavigate } from "react-router-dom"
import { AccountProfileView } from "@/components/AccountProfileView"
import { useAuth } from "@/context/AuthContext"
import { MentorDashboardPage } from "@/features/mentor/MentorDashboardPage"
import { MentorDataProvider, useMentorData } from "@/features/mentor/MentorDataContext"
import { MentorShell } from "@/features/mentor/MentorShell"

function MentorProfileRoute() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const { lessons, oaProblems, projectsForReview, topicDoubts } = useMentorData()
  const pendingCapstones = projectsForReview.filter((p) => p.status === "pending").length
  const openDoubts = topicDoubts.filter((d) => d.status === "open").length

  return (
    <MentorShell activePath="/mentor/profile" title="Profile" onNavigate={(href) => navigate(href)}>
      <AccountProfileView
        roleLabel="Faculty mentor"
        kpis={[
          { label: "Lessons", value: String(lessons.length) },
          { label: "Questions", value: String(oaProblems.length), tone: "blue" },
          { label: "Open Queue", value: String(pendingCapstones + openDoubts), tone: "accent" },
        ]}
        onSignOut={() => void logout().then(() => navigate("/login"))}
      />
    </MentorShell>
  )
}

export default function MentorRoutes() {
  return (
    <MentorDataProvider>
      <Routes>
        <Route index element={<MentorDashboardPage />} />
        <Route path="curriculum" element={<MentorDashboardPage />} />
        <Route path="assessments" element={<MentorDashboardPage />} />
        <Route path="operations" element={<MentorDashboardPage />} />
        <Route path="capstones" element={<MentorDashboardPage />} />
        <Route path="profile" element={<MentorProfileRoute />} />
        <Route path="*" element={<MentorDashboardPage />} />
      </Routes>
    </MentorDataProvider>
  )
}
