import { Component, type ErrorInfo, type ReactNode } from 'react'

interface PageErrorBoundaryProps {
  /** Clears the error when it changes, e.g. the current path, so moving to another page tries again. */
  resetKey?: string
  children: ReactNode
}

interface PageErrorBoundaryState {
  hasError: boolean
  resetKey?: string
}

/** Catches a page that fails to load or render, so the tab bar stays usable and the person can reload. */
export class PageErrorBoundary extends Component<PageErrorBoundaryProps, PageErrorBoundaryState> {
  state: PageErrorBoundaryState = { hasError: false, resetKey: this.props.resetKey }

  static getDerivedStateFromProps(props: PageErrorBoundaryProps, state: PageErrorBoundaryState): Partial<PageErrorBoundaryState> | null {
    return props.resetKey === state.resetKey ? null : { hasError: false, resetKey: props.resetKey }
  }

  static getDerivedStateFromError(): Partial<PageErrorBoundaryState> {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Page failed to render', error, info.componentStack)
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
        <h1 className="text-2xl font-bold">This page didn’t load</h1>
        <p className="text-muted-foreground">Your workouts are safe on this device. Reload to get the latest version of the app.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex min-h-11 items-center justify-center rounded-full bg-primary px-5 font-medium text-primary-foreground"
        >
          Reload
        </button>
      </main>
    )
  }
}
