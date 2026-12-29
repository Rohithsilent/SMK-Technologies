import type { ReactNode } from "react"
import { BarChart3, Building2, FileSpreadsheet, User, Users } from "lucide-react"
import WorkspaceShell, { type WorkspaceNavGroup } from "@/components/WorkspaceShell"
import { useAuth } from "@/context/AuthContext"
import { useTpoData } from "@/features/tpo/TpoDataContext"

interface TpoShellProps {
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

export function TpoShell({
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
}: TpoShellProps) {
  const { profile, logout } = useAuth()
  const { college, cohortTelemetry } = useTpoData()

  const navGroups: WorkspaceNavGroup[] = [
    {
      heading: "TPO Command Center",
      items: [
        {
          label: "Cohort Overview",
          href: "/tpo",
          icon: BarChart3,
          active: activePath === "/tpo",
        },
        {
          label: "Students Roster",
          href: "/tpo/students",
          icon: Users,
          active: activePath.startsWith("/tpo/students"),
        },
        {
          label: "Topic Bottlenecks",
          href: "/tpo/bottlenecks",
          icon: Building2,
          active: activePath.startsWith("/tpo/bottlenecks"),
        },
        {
          label: "NAAC Reports",
          href: "/tpo/reports",
          icon: FileSpreadsheet,
          active: activePath.startsWith("/tpo/reports"),
        },
      ],
    },
    {
      heading: "Account",
      items: [
        {
          label: "Profile",
          href: "/tpo/profile",
          icon: User,
          active: activePath.startsWith("/tpo/profile"),
        },
      ],
    },
  ]

  return (
    <WorkspaceShell
      activePath={activePath}
      roleBadge="College TPO"
      identityTitle={profile?.fullName ?? "Placement Officer"}
      identityMeta={college?.name || "View profile"}
      profileHref="/tpo/profile"
      navGroups={navGroups}
      footerStats={[
        { label: "Students", value: String(cohortTelemetry.length) },
        {
          label: "Avg OA",
          value:
            cohortTelemetry.length > 0
              ? `${Math.round(
                  cohortTelemetry.reduce((s, x) => s + x.oaBestRatio, 0) / cohortTelemetry.length,
                )}%`
              : "—",
        },
      ]}
      footerNote="SMK TechVora · TPO"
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
