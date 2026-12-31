import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { setToastListener, type Toast } from '@/lib/toast'

const DEFAULT_DURATION_MS = 2500
/** A message with Undo stays a little longer, so there is time to tap it. */
const ACTION_DURATION_MS = 4000

/** Renders `showToast` messages as a small dark pill floating above the bottom bars (see `.gs-toast-host`). Mount once near the app root. */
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
      className="gs-toast-host pointer-events-none fixed inset-x-0 z-[65] flex justify-center px-4 lg:left-[var(--gs-sidebar-width)]"
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex min-h-11 max-w-full items-center gap-2.5 rounded-[1.375rem] bg-foreground py-1 pr-1.5 pl-3 text-background shadow-lg shadow-black/30 motion-safe:animate-[gs-toast-in_220ms_cubic-bezier(0.2,0.9,0.3,1.2)]"
        >
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check aria-hidden="true" strokeWidth={3} className="size-3" />
          </span>
          <span className="min-w-0 py-1.5 pr-2 text-sm leading-snug font-semibold">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action?.onSelect()
                setToast(undefined)
              }}
              className="-my-1 flex min-h-11 shrink-0 items-center"
            >
              <span className="flex h-8 items-center rounded-full bg-background/15 px-3.5 text-sm font-bold active:bg-background/30">{toast.action.label}</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
