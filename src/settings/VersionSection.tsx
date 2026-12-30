import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { t } from '@/i18n/translate'
import { showToast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { checkForUpdate } from '@/pwa/check-for-update'

/** Which build this phone runs, and a button that fetches the newest one now instead of waiting for the next launch. */
export function VersionSection() {
  const [isChecking, setIsChecking] = useState(false)

  async function check() {
    setIsChecking(true)
    const result = await checkForUpdate()
    if (result === 'updating') return
    setIsChecking(false)
    showToast(t(result === 'current' ? 'settings.version.current' : 'settings.version.failed'))
  }

  return (
    <section aria-label={t('settings.version.title')} className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <div>
        <h2 className="font-semibold">{t('settings.version.title')}</h2>
        <p className="text-sm text-muted-foreground tabular-nums">{__APP_VERSION__}</p>
      </div>
      <button
        type="button"
        onClick={() => void check()}
        disabled={isChecking}
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-secondary px-4 font-semibold disabled:opacity-60"
      >
        <RefreshCw aria-hidden="true" className={cn('size-4', isChecking && 'animate-spin')} />
        {t(isChecking ? 'settings.version.checking' : 'settings.version.check')}
      </button>
    </section>
  )
}
