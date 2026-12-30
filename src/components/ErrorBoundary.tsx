import { Component, type ErrorInfo, type ReactNode } from "react"
import { AlertTriangle, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  message: string
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: "",
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || "Unexpected rendering error",
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Application boundary caught error:", error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      let displayDetail = this.state.message
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string }
        if (parsed?.error) {
          displayDetail = `${parsed.operationType ? `${parsed.operationType.toUpperCase()}: ` : ""}${parsed.error}`
        }
      } catch {
        // Plain error message
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground sm:px-6 sm:py-16">
          <div role="alert" className="editorial-panel w-full max-w-lg border p-5 sm:p-8">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="size-5 shrink-0 text-path-accent" aria-hidden="true" />
              <h1 className="font-display text-2xl text-foreground sm:text-3xl">
                Something interrupted this view.
              </h1>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Refresh or return home to continue your session safely.
            </p>
            {displayDetail && (
              <details className="mt-4 border border-border/80 bg-secondary/35 px-3 py-2 text-xs text-muted-foreground">
                <summary className="cursor-pointer font-mono font-medium text-foreground">
                  Technical details
                </summary>
                <p className="mt-2 break-words font-mono leading-relaxed">{displayDetail}</p>
              </details>
            )}
            <div className="mt-6 flex flex-col flex-wrap items-stretch gap-2.5 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => this.setState({ hasError: false, message: "" })}
              >
                Try again
              </Button>
              <Button
                type="button"
                className="w-full sm:w-auto"
                onClick={() => {
                  this.setState({ hasError: false, message: "" })
                  window.location.href = "/"
                }}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Return to SMK TechVora
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
