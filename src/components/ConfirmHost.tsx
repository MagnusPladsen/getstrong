import { useEffect, useRef, useState } from 'react'
import { setConfirmListener, type ConfirmOptions } from '@/lib/confirm-action'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/translate'

type OpenRequest = ConfirmOptions & { resolve: (isConfirmed: boolean) => void }

/** Renders the "Are you sure?" dialog for `confirmAction`. Mount once near the app root. */
export function ConfirmHost() {
  const [request, setRequest] = useState<OpenRequest>()
  const cancelButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setConfirmListener((next) => setRequest(next))
    return () => setConfirmListener(undefined)
  }, [])

  useEffect(() => {
    if (!request) return
    cancelButton.current?.focus()
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') close(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  })

  function close(isConfirmed: boolean) {
    request?.resolve(isConfirmed)
    setRequest(undefined)
  }

  if (!request) return null
  const isDestructive = request.isDestructive ?? true
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-4 lg:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) close(false)
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={request.message ? 'confirm-message' : undefined}
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-border bg-background p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] motion-safe:animate-[gs-line-in_150ms_ease-out]"
      >
        <h2 id="confirm-title" className="text-xl font-bold">
          {request.title}
        </h2>
        {request.message && (
          <p id="confirm-message" className="whitespace-pre-line text-muted-foreground">
            {request.message}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button ref={cancelButton} type="button" onClick={() => close(false)} className="min-h-12 rounded-xl border border-border bg-card font-medium">
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={() => close(true)}
            className={cn('min-h-12 rounded-xl font-semibold', isDestructive ? 'bg-destructive text-white' : 'bg-primary text-primary-foreground')}
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
