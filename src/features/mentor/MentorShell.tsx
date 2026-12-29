import type { ReactNode } from "react"
import { BookOpen, Calendar, FolderGit2, Terminal, User } from "lucide-react"
import WorkspaceShell, { type WorkspaceNavGroup } from "@/components/WorkspaceShell"
import { useAuth } from "@/context/AuthContext"
import { useMentorData } from "@/features/mentor/MentorDataContext"

interface MentorShellProps {
  activePath: string
  eyebrow?: string
  title: ReactNode
  subtitle?: string
  statusChips?: ReactNode
  helpContent?: ReactNode
  headerActions?: ReactNode
  onNavigate: (href: string) => void
  children: ReactNode
}

export function MentorShell({
  activePath,
  eyebrow,
  title,
  subtitle,
  statusChips,
  helpContent,
  headerActions,
  onNavigate,
  children,
}: MentorShellProps) {
  const { profile, logout } = useAuth()
  const { lessons, oaProblems, projectsForReview, topicDoubts } = useMentorData()

  const pendingCapstones = projectsForReview.filter((p) => p.status === "pending").length
  const openDoubts = topicDoubts.filter((d) => d.status === "open").length

  const navGroups: WorkspaceNavGroup[] = [
    {
      heading: "Teaching & Curriculum",
      items: [
        {
          label: "Lessons & LeetCode",
          href: "/mentor",
          icon: BookOpen,
          active: activePath === "/mentor" || activePath.startsWith("/mentor/curriculum"),
        },
        {
          label: "Tests & Question Bank",
          href: "/mentor/assessments",
          icon: Terminal,
          active: activePath.startsWith("/mentor/assessments"),
        },
        {
          label: "Attendance & Certs",
          href: "/mentor/operations",
          icon: Calendar,
          active: activePath.startsWith("/mentor/operations"),
        },
        {
          label: "Project Reviews",
          href: "/mentor/capstones",
          icon: FolderGit2,
          active: activePath.startsWith("/mentor/capstones"),
        },
      ],
    },
    {
      heading: "Account",
      items: [
        {
          label: "Profile",
          href: "/mentor/profile",
          icon: User,
          active: activePath.startsWith("/mentor/profile"),
        },
      ],
    },
  ]

  return (
    <WorkspaceShell
      activePath={activePath}
      roleBadge="Faculty mentor"
      identityTitle={profile?.fullName ?? "Mentor"}
      identityMeta="View profile"
      profileHref="/mentor/profile"
      navGroups={navGroups}
      footerStats={[
        { label: "Lessons", value: String(lessons.length) },
        { label: "Questions", value: String(oaProblems.length) },
        { label: "Queue", value: String(pendingCapstones + openDoubts) },
      ]}
      footerNote="SMK TechVora · Mentor"
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      statusChips={statusChips}
      helpContent={helpContent}
      headerActions={headerActions}
      onNavigate={onNavigate}
      onSignOut={() => {
        void logout().then(() => onNavigate("/login"))
      }}
    >
      {children}
    </WorkspaceShell>
  )
}
