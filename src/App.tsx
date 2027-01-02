import { lazy, Suspense, useEffect } from "react"
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom"
import { RequireRole } from "@/components/guards/RequireRole"
import { safeDecodeURIComponent } from "@/lib/firestoreHelpers"
import AuthPage from "@/pages/AuthPage"
import DiagnosticPage from "@/pages/DiagnosticPage"
import LandingPage from "@/pages/LandingPage"
import NotFoundPage from "@/pages/NotFoundPage"
import VerifyTranscriptPage from "@/pages/VerifyTranscriptPage"
import ProgramPage, { getProgramForPath, programs } from "./ProgramPage"

// Lazy-loaded isolated role, public about & demo bundles
const AboutPage = lazy(() => import("@/pages/AboutPage"))
const StudentRoutes = lazy(() => import("@/features/student/StudentRoutes"))
const TpoRoutes = lazy(() => import("@/features/tpo/TpoRoutes"))
const MentorRoutes = lazy(() => import("@/features/mentor/MentorRoutes"))
const AdminRoutes = lazy(() => import("@/features/admin/AdminRoutes"))
const DemoRoutes = lazy(() => import("@/features/demo/DemoRoutes"))

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="border border-border bg-secondary/40 px-6 py-4 font-mono text-sm text-muted-foreground">
        Loading workspace...
      </div>
    </div>
  )
}

function ProgramRouteWrapper({ onNavigate }: { onNavigate: (href: string) => void }) {
  const { slug = "" } = useParams()
  const program = getProgramForPath(`/programs/${slug}`) ?? programs.find((p) => p.slug === slug)
  if (!program) {
    return <NotFoundPage onNavigate={onNavigate} />
  }
  return (
    <ProgramPage
      program={program}
      onSelectProgram={(nextSlug) => onNavigate(`/programs/${nextSlug}`)}
      onNavigate={onNavigate}
    />
  )
}

function VerifyRouteWrapper({ onNavigate }: { onNavigate: (href: string) => void }) {
  const { handle = "" } = useParams()
  return <VerifyTranscriptPage handle={safeDecodeURIComponent(handle)} onNavigate={onNavigate} />
}

function App() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    const program = getProgramForPath(pathname)
    if (program) {
      document.title = `${program.shortName} Roadmap | SMK TechVora`
    } else if (pathname.startsWith("/register")) {
      document.title = "Student & Campus Registration | SMK TechVora"
    } else if (pathname.startsWith("/login")) {
      document.title = "Sign In | SMK TechVora"
    } else if (pathname.startsWith("/forgot-password")) {
      document.title = "Reset Password | SMK TechVora"
    } else if (pathname.startsWith("/diagnostic")) {
      document.title = "Adaptive Readiness Diagnostic | SMK TechVora"
    } else if (pathname.startsWith("/demo/student")) {
      document.title = "Student Portal Demo | SMK TechVora"
    } else if (pathname.startsWith("/demo/mentor")) {
      document.title = "Mentor Studio Demo | SMK TechVora"
    } else if (pathname.startsWith("/demo/tpo")) {
      document.title = "TPO Dashboard Demo | SMK TechVora"
    } else if (pathname.startsWith("/demo/transcript")) {
      document.title = "Verified Transcript Demo | SMK TechVora"
    } else if (pathname.startsWith("/demo")) {
      document.title = "Interactive Demo Hub | SMK TechVora"
    } else if (pathname.startsWith("/portal")) {
      document.title = "Student Portal & Coding Lab | SMK TechVora"
    } else if (pathname.startsWith("/tpo")) {
      document.title = "TPO Cohort Command Center | SMK TechVora"
    } else if (pathname.startsWith("/mentor")) {
      document.title = "Mentor Studio | SMK TechVora"
    } else if (pathname.startsWith("/admin")) {
      document.title = "Admin Console | SMK TechVora"
    } else if (pathname.startsWith("/verify")) {
      document.title = "SMK Verified Skill Transcript | SMK TechVora"
    } else if (pathname.startsWith("/about")) {
      document.title = "About SMK TechVora — Mission & Builders"
    } else if (pathname === "/" || pathname === "/index.html") {
      document.title = "SMK TechVora — Engineering Lab & Campus LMS"
    } else {
      document.title = "Page Not Found | SMK TechVora"
    }
  }, [pathname])

  function handleNavigate(target: string) {
    if (/^https?:\/\//.test(target)) {
      try {
        const externalUrl = new URL(target)
        if (externalUrl.origin === window.location.origin) {
          navigate(`${externalUrl.pathname}${externalUrl.search}${externalUrl.hash}`)
        }
      } catch {
        // ignore invalid URL
      }
      return
    }
    const url = new URL(target, window.location.origin)
    const nextPath = url.pathname
    const hashId = safeDecodeURIComponent(url.hash.replace(/^#/, ""))

    if (nextPath !== window.location.pathname) {
      navigate(`${nextPath}${url.search}${url.hash}`)
      if (hashId) {
        window.setTimeout(() => {
          document.getElementById(hashId)?.scrollIntoView({ behavior: "smooth", block: "start" })
        }, 80)
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" })
      }
      return
    }

    if (hashId) {
      window.history.replaceState({}, "", `${nextPath}${url.search}${url.hash}`)
      document.getElementById(hashId)?.scrollIntoView({ behavior: "smooth", block: "start" })
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public Marketing & Standalone Tools */}
        <Route path="/" element={<LandingPage onNavigate={handleNavigate} />} />
        <Route path="/about" element={<AboutPage onNavigate={handleNavigate} />} />
        <Route path="/programs/:slug" element={<ProgramRouteWrapper onNavigate={handleNavigate} />} />
        <Route path="/diagnostic/*" element={<DiagnosticPage onNavigate={handleNavigate} />} />
        <Route path="/verify" element={<VerifyTranscriptPage handle="" onNavigate={handleNavigate} />} />
        <Route path="/verify/:handle" element={<VerifyRouteWrapper onNavigate={handleNavigate} />} />

        {/* Authentication */}
        <Route
          path="/register/*"
          element={<AuthPage mode="register" pathname={pathname} onNavigate={handleNavigate} />}
        />
        <Route
          path="/login/*"
          element={<AuthPage mode="login" pathname={pathname} onNavigate={handleNavigate} />}
        />
        <Route
          path="/forgot-password/*"
          element={<AuthPage mode="reset" pathname={pathname} onNavigate={handleNavigate} />}
        />

        {/* Completely Isolated Interactive Demo Sandbox (Zero Auth / Zero Firestore) */}
        <Route path="/demo/*" element={<DemoRoutes />} />

        {/* Strictly Isolated Authenticated Role Dashboards */}
        <Route
          path="/portal/*"
          element={
            <RequireRole allowedRoles={["student"]} requireVerifiedEmail>
              <StudentRoutes />
            </RequireRole>
          }
        />
        <Route
          path="/tpo/*"
          element={
            <RequireRole allowedRoles={["tpo"]} requireVerifiedEmail>
              <TpoRoutes />
            </RequireRole>
          }
        />
        <Route
          path="/mentor/*"
          element={
            <RequireRole allowedRoles={["mentor"]} requireVerifiedEmail>
              <MentorRoutes />
            </RequireRole>
          }
        />
        <Route
          path="/admin/*"
          element={
            <RequireRole allowedRoles={["admin"]} requireVerifiedEmail>
              <AdminRoutes />
            </RequireRole>
          }
        />

        {/* Clean 404 Fallback */}
        <Route path="/index.html" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage onNavigate={handleNavigate} />} />
      </Routes>
    </Suspense>
  )
}

export default App
