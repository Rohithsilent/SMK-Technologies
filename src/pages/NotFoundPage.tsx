import { ArrowLeft, Compass } from "lucide-react"
import SiteFooter from "@/components/SiteFooter"
import SiteHeader from "@/components/SiteHeader"
import { Button } from "@/components/ui/button"

export default function NotFoundPage({ onNavigate }: { onNavigate: (href: string) => void }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader mode="app" onNavigate={onNavigate} />

      <main className="flex flex-1 items-center justify-center px-5 pt-24 pb-16 sm:px-8">
        <div className="editorial-panel w-full max-w-lg border p-8 text-center">
          <p className="font-mono text-sm text-path-accent">404</p>
          <h1 className="mt-1 font-display text-5xl text-foreground">Page not found</h1>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => onNavigate("/")} className="cursor-pointer">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to Home
            </Button>
            <Button
              type="button"
              variant="glass"
              onClick={() => onNavigate("/demo")}
              className="cursor-pointer"
            >
              <Compass className="size-4" aria-hidden="true" />
              Interactive Demo
            </Button>
          </div>
        </div>
      </main>

      <SiteFooter mode="app" onNavigate={onNavigate} />
    </div>
  )
}
