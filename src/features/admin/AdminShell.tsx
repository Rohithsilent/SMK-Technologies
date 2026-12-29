import type { ReactNode } from "react"
import {
  Building2,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Layers,
  User,
} from "lucide-react"
import WorkspaceShell, { type WorkspaceNavGroup } from "@/components/WorkspaceShell"
import { useAuth } from "@/context/AuthContext"
import { useAdminData } from "@/features/admin/AdminDataContext"

interface AdminShellProps {
  activePath: string
  eyebrow?: string
  title: ReactNode
  subtitle?: string
  statusChips?: ReactNode
  helpContent?: ReactNode
  onNavigate: (href: string) => void
  children: ReactNode
}

export function AdminShell({
  activePath,
  eyebrow,
  title,
  subtitle,
  statusChips,
  helpContent,
  onNavigate,
  children,
}: AdminShellProps) {
  const { profile, isBootstrapAdmin, logout } = useAuth()
  const { colleges, cohorts, enquiries } = useAdminData()

  const navGroups: WorkspaceNavGroup[] = [
    {
      heading: "Platform Governance",
      items: [
        {
          label: "Overview",
          href: "/admin",
          icon: LayoutDashboard,
          active: activePath === "/admin",
        },
        {
          label: "Partner Colleges",
          href: "/admin/colleges",
          icon: Building2,
          active: activePath.startsWith("/admin/colleges"),
        },
        {
          label: "Cohorts & Codes",
          href: "/admin/cohorts",
          icon: Layers,
          active: activePath.startsWith("/admin/cohorts"),
        },
        {
          label: "Users & Roles",
          href: "/admin/users",
          icon: KeyRound,
          active: activePath.startsWith("/admin/users"),
        },
        {
          label: "Campus Enquiries",
          href: "/admin/enquiries",
          icon: Inbox,
          active: activePath.startsWith("/admin/enquiries"),
        },
      ],
    },
    {
      heading: "Account",
      items: [
        {
          label: "Profile",
          href: "/admin/profile",
          icon: User,
          active: activePath.startsWith("/admin/profile"),
        },
      ],
    },
  ]

  return (
    <WorkspaceShell
      activePath={activePath}
      roleBadge={isBootstrapAdmin ? "Bootstrap admin" : "Platform admin"}
      identityTitle={profile?.fullName ?? "Admin"}
      identityMeta="View profile"
      profileHref="/admin/profile"
      navGroups={navGroups}
      footerStats={[
        { label: "Colleges", value: String(colleges.length) },
        { label: "Cohorts", value: String(cohorts.length) },
        { label: "Leads", value: String(enquiries.length) },
      ]}
      footerNote="SMK TechVora · Admin"
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      statusChips={statusChips}
      helpContent={helpContent}
      onNavigate={onNavigate}
      onSignOut={() => {
        void logout().then(() => onNavigate("/login"))
      }}
    >
      {children}
    </WorkspaceShell>
  )
}
