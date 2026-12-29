import type { ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import {
  Award,
  BarChart3,
  Compass,
  GraduationCap,
  LogIn,
  UserPlus,
  Wrench,
} from "lucide-react"
import { InfoTip } from "@/components/ui/visual-primitives"
import WorkspaceShell, { type WorkspaceNavGroup } from "@/components/WorkspaceShell"

interface DemoShellProps {
  activePath: string
  eyebrow?: string
  title: ReactNode
  subtitle?: string
  statusChips?: ReactNode
  helpContent?: ReactNode
  headerActions?: ReactNode
  children: ReactNode
}

export function DemoShell({
  activePath,
  eyebrow: _eyebrow,
  title,
  subtitle,
  statusChips,
  helpContent,
  headerActions,
  children,
}: DemoShellProps) {
  const navigate = useNavigate()

  const navGroups: WorkspaceNavGroup[] = [
    {
      heading: "Interactive Product Tours",
      items: [
        {
          label: "Demo Tour Hub",
          href: "/demo",
          icon: Compass,
          active: activePath === "/demo",
        },
        {
          label: "Student Portal Demo",
          href: "/demo/student",
          icon: GraduationCap,
          active: activePath.startsWith("/demo/student"),
        },
        {
          label: "TPO Analytics Demo",
          href: "/demo/tpo",
          icon: BarChart3,
          active: activePath.startsWith("/demo/tpo"),
        },
        {
          label: "Mentor Studio Demo",
          href: "/demo/mentor",
          icon: Wrench,
          active: activePath.startsWith("/demo/mentor"),
        },
        {
          label: "Sample Transcript",
          href: "/demo/transcript/arjun-cse26",
          icon: Award,
          active: activePath.startsWith("/demo/transcript"),
        },
      ],
    },
  ]

  return (
    <WorkspaceShell
      activePath={activePath}
      roleBadge="Demo sandbox"
      identityTitle="Interactive preview"
      identityMeta="Read-only sample cohort"
      identityActions={
        <div className="grid gap-1.5">
          <button
            type="button"
            onClick={() => navigate("/register")}
            className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] bg-primary px-2.5 py-1.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-[var(--coral-fill)] hover:text-white cursor-pointer"
          >
            <UserPlus className="size-3.5 shrink-0" aria-hidden="true" />
            Create Live Account
          </button>
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] border border-border px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:border-accent hover:text-foreground cursor-pointer"
          >
            <LogIn className="size-3.5 shrink-0" aria-hidden="true" />
            Sign In
          </button>
        </div>
      }
      navGroups={navGroups}
      footerNote="SMK TechVora · Demo"
      title={title}
      helpContent={helpContent ?? subtitle}
      statusChips={
        <>
          <span className="inline-flex items-center gap-1.5 border border-accent/40 bg-[var(--coral-bg)] px-2 py-0.5 text-[13px] font-medium text-foreground">
            Sample data
            <InfoTip label="Demo sandbox info">
              Actions stay in browser memory only and never touch live campus accounts or Firestore.
            </InfoTip>
          </span>
          {statusChips}
        </>
      }
      headerActions={headerActions}
      onNavigate={(href) => navigate(href)}
    >
      {children}
    </WorkspaceShell>
  )
}
