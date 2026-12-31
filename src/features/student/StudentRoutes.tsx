import { Route, Routes } from "react-router-dom"
import { ProblemSolverPage } from "@/features/student/ProblemSolverPage"
import { StudentDataProvider } from "@/features/student/StudentDataContext"
import { StudentDiagnosticHubPage } from "@/features/student/StudentDiagnosticHubPage"
import { StudentPortalPage } from "@/features/student/StudentPortalPage"
import { StudentProfilePage } from "@/features/student/StudentProfilePage"

export default function StudentRoutes() {
  return (
    <StudentDataProvider>
      <Routes>
        <Route index element={<StudentPortalPage />} />
        <Route path="diagnostic" element={<StudentDiagnosticHubPage />} />
        <Route path="learn" element={<StudentPortalPage />} />
        <Route path="leetcode" element={<StudentPortalPage />} />
        <Route path="assessments" element={<StudentPortalPage />} />
        <Route path="assessments/:problemId" element={<ProblemSolverPage />} />
        <Route path="roadmap" element={<StudentPortalPage />} />
        <Route path="projects" element={<StudentPortalPage />} />
        <Route path="profile" element={<StudentProfilePage />} />
        <Route path="*" element={<StudentPortalPage />} />
      </Routes>
    </StudentDataProvider>
  )
}
