import { useEffect, useState } from 'react'
import { setToastListener, type Toast } from '@/lib/toast'

const DEFAULT_DURATION_MS = 4000
const ACTION_DURATION_MS = 6000

/** Renders `showToast` messages above the tab bar, workout bar, rest timer and the finish page's Done bar. Mount once near the app root. */
export function ToastHost() {
  const [toast, setToast] = useState<Toast>()

  useEffect(() => {
    setToastListener(setToast)
    return () => setToastListener(undefined)
  }, [])

  useEffect(() => {
    if (!toast) return
    const durationMs = toast.durationMs ?? (toast.action ? ACTION_DURATION_MS : DEFAULT_DURATION_MS)
    const timeout = setTimeout(() => setToast((current) => (current?.id === toast.id ? undefined : current)), durationMs)
    return () => clearTimeout(timeout)
  }, [toast])

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 z-[65] flex justify-center px-4 lg:left-[var(--gs-sidebar-width)]"
      style={{
        bottom:
          'calc(var(--gs-tab-bar-height) + var(--gs-rest-banner-height, 0px) + var(--gs-workout-bar-height, 0px) + var(--gs-finish-bar-height, 0px) + env(safe-area-inset-bottom) + 12px)',
      }}
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex min-h-12 w-full max-w-md items-center gap-3 rounded-2xl border border-border bg-popover py-1 pl-4 pr-1 text-popover-foreground shadow-xl motion-safe:animate-[gs-toast-in_220ms_cubic-bezier(0.2,0.9,0.3,1.2)]"
        >
          <span className="min-w-0 flex-1 py-2 text-sm font-medium">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action?.onSelect()
                setToast(undefined)
              }}
              className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-bold text-primary active:bg-muted"
            >
              {toast.action.label}
            </button>
          )}
          {!toast.action && <span className="w-3" />}
        </div>
      )}
    </div>
  )
}
