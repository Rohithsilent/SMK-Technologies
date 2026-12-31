import { type ReactNode } from "react"
import {
  Award,
  BookOpen,
  Code2,
  FolderGit2,
  GraduationCap,
  PanelsTopLeft,
  Sparkles,
  Terminal,
  User,
} from "lucide-react"
import WorkspaceShell, { type WorkspaceNavGroup } from "@/components/WorkspaceShell"
import { useAuth } from "@/context/AuthContext"
import { programs } from "@/data/roadmaps"
import { OA_PROBLEMS } from "@/lib/oaEngine"
import { useStudentData } from "@/features/student/StudentDataContext"

const TOTAL_TOPICS = programs.reduce(
  (sum, p) => sum + p.stages.reduce((acc, s) => acc + s.topics.length, 0),
  0,
)

interface StudentShellProps {
  activePath: string
  eyebrow?: string
  title: ReactNode
  subtitle?: string
  statusChips?: ReactNode
  helpContent?: ReactNode
  headerActions?: ReactNode
  banner?: ReactNode
  onNavigate: (href: string) => void
  children: ReactNode
}

export function StudentShell({
  activePath,
  eyebrow,
  title,
  subtitle,
  statusChips,
  helpContent,
  headerActions,
  banner,
  onNavigate,
  children,
}: StudentShellProps) {
  const { profile, logout } = useAuth()
  const { cohorts, latestOfficialDiagnostic, latestDiagnostic, verifiedTopicIds, oaSubmissions, oaProblems } = useStudentData()

  const latestDiagScore =
    latestOfficialDiagnostic?.overallScore ?? latestDiagnostic?.overallScore ?? null
  const passedOaCount = oaSubmissions.filter((s) => s.status === "passed").length
  const totalOaCount = oaProblems.length + OA_PROBLEMS.length
  const transcriptHandle = profile?.handle ?? ""

  const navGroups: WorkspaceNavGroup[] = [
    {
      heading: "Student LMS",
      items: [
        {
          label: "Portal Overview",
          href: "/portal",
          icon: PanelsTopLeft,
          active: activePath === "/portal",
        },
        {
          label: "Interactive Lessons",
          href: "/portal/learn",
          icon: GraduationCap,
          active: activePath.startsWith("/portal/learn"),
        },
        {
          label: "LeetCode Tracker",
          href: "/portal/leetcode",
          icon: Code2,
          active: activePath.startsWith("/portal/leetcode"),
        },
        {
          label: "Coding Tests",
          href: "/portal/assessments",
          icon: Terminal,
          active: activePath.startsWith("/portal/assessments"),
        },
        {
          label: "Verified Roadmap",
          href: "/portal/roadmap",
          icon: BookOpen,
          active: activePath.startsWith("/portal/roadmap"),
        },
        {
          label: "My Projects",
          href: "/portal/projects",
          icon: FolderGit2,
          active: activePath.startsWith("/portal/projects"),
        },
      ],
    },
    {
      heading: "Credentials & Tools",
      items: [
        {
          label: "Profile",
          href: "/portal/profile",
          icon: User,
          active: activePath.startsWith("/portal/profile"),
        },
        {
          label: "Diagnostic",
          href: "/portal/diagnostic",
          icon: Sparkles,
          active: activePath.startsWith("/portal/diagnostic"),
        },
        ...(transcriptHandle
          ? [
              {
                label: "Skill Transcript",
                href: `/verify/${transcriptHandle}`,
                icon: Award,
                active: false,
              },
            ]
          : []),
      ],
    },
  ]

  const activeCohort = cohorts[0]
  const roleBadge = activeCohort
    ? `${activeCohort.collegeName} · ${activeCohort.name}`
    : profile?.cohortId
      ? "Campus cohort"
      : "Student"

  return (
      <WorkspaceShell
        activePath={activePath}
        roleBadge={roleBadge}
        identityTitle={profile?.fullName ?? "Student"}
        identityMeta={profile?.rollNo || "View profile"}
        profileHref="/portal/profile"
        navGroups={navGroups}
        footerStats={[
          { label: "Diag", value: latestDiagScore !== null ? `${latestDiagScore}%` : "—" },
          { label: "Topics", value: `${verifiedTopicIds.size}/${TOTAL_TOPICS}` },
          { label: "OA", value: `${passedOaCount}/${totalOaCount}` },
        ]}
        footerNote="SMK TechVora · Student"
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        statusChips={statusChips}
        helpContent={helpContent}
        headerActions={headerActions}
        banner={banner}
        onNavigate={onNavigate}
        onSignOut={() => {
          void logout().then(() => onNavigate("/login"))
        }}
      >
        {children}
      </WorkspaceShell>
  )
}
