import { Navigate, Route, Routes } from "react-router-dom"
import { DemoHubPage } from "@/features/demo/DemoHubPage"
import { DemoMentorPage } from "@/features/demo/DemoMentorPage"
import { DemoStudentPage } from "@/features/demo/DemoStudentPage"
import { DemoTpoPage } from "@/features/demo/DemoTpoPage"
import { DemoTranscriptPage } from "@/features/demo/DemoTranscriptPage"

export default function DemoRoutes() {
  return (
    <Routes>
      <Route index element={<DemoHubPage />} />
      <Route path="student/*" element={<DemoStudentPage />} />
      <Route path="tpo" element={<DemoTpoPage />} />
      <Route path="mentor" element={<DemoMentorPage />} />
      <Route path="transcript" element={<Navigate to="/demo/transcript/arjun-cse26" replace />} />
      <Route path="transcript/:handle" element={<DemoTranscriptPage />} />
      <Route path="*" element={<Navigate to="/demo" replace />} />
    </Routes>
  )
}
