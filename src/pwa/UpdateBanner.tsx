import { X } from 'lucide-react'
import { t } from '@/i18n/translate'
import { applyWaitingUpdate, dismissWaitingUpdate, useIsUpdateWaiting } from './waiting-update'

/**
 * A row in the page (never floating, so it cannot cover a field or the Finish button) that shows while an
 * open workout holds a downloaded version back. "Update" switches now; everything is saved as you go.
 */
export function UpdateBanner({ className }: { /** Spacing around the row, for the place it sits in. */ className?: string }) {
  const isWaiting = useIsUpdateWaiting()
  if (!isWaiting) return null
  return (
    <div className={className}>
      <div role="status" className="flex min-h-12 items-center gap-1 rounded-2xl border border-border bg-card py-0.5 pr-0.5 pl-4 motion-safe:animate-[gs-fade-in_200ms_ease-out]">
        <p className="min-w-0 flex-1 py-2 text-sm font-medium">{t('pwa.update.ready')}</p>
        <button type="button" onClick={applyWaitingUpdate} className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-bold text-primary active:bg-secondary">
          {t('pwa.update.apply')}
        </button>
        <button
          type="button"
          onClick={dismissWaitingUpdate}
          aria-label={t('pwa.update.dismiss')}
          title={t('pwa.update.dismiss')}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground active:bg-secondary"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
    </div>
  )
}
