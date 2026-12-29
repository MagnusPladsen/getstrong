import { useEffect, useRef, useState } from 'react'
import { setConfirmListener, type ConfirmOptions } from '@/lib/confirm-action'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/translate'
import { BottomSheet } from './BottomSheet'

type OpenRequest = ConfirmOptions & { resolve: (isConfirmed: boolean) => void }

/**
 * Renders the "Are you sure?" sheet for `confirmAction`. Mount once near the app root.
 * Pulling it down, tapping outside it and Escape all count as Cancel.
 */
export function ConfirmHost() {
  const [request, setRequest] = useState<OpenRequest>()
  const cancelButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setConfirmListener((next) => setRequest(next))
    return () => setConfirmListener(undefined)
  }, [])

  useEffect(() => {
    if (request) cancelButton.current?.focus({ preventScroll: true })
  }, [request])

  function close(isConfirmed: boolean) {
    request?.resolve(isConfirmed)
    setRequest(undefined)
  }

  if (!request) return null
  const isDestructive = request.isDestructive ?? true
  return (
    <BottomSheet
      role="alertdialog"
      labelledBy="confirm-title"
      describedBy={request.message ? 'confirm-message' : undefined}
      onClose={() => close(false)}
      className="gap-4"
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
        <button ref={cancelButton} type="button" onClick={() => close(false)} className="min-h-12 rounded-xl border border-border bg-card font-medium active:bg-secondary">
          {t('common.cancel')}
        </button>
        <button
          type="button"
          onClick={() => close(true)}
          className={cn('min-h-12 rounded-xl font-semibold active:opacity-80', isDestructive ? 'bg-destructive text-white' : 'bg-primary text-primary-foreground')}
        >
          {request.confirmLabel}
        </button>
      </div>
    </BottomSheet>
  )
}
