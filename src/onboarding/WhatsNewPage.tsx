import { useEffect } from 'react'
import { BackButton } from '@/components/BackButton'
import { groupByRelease } from '@/home/whats-new'
import { t } from '@/i18n/translate'
import { markWhatsNewSeen } from './first-run-store'
import { WhatsNewList } from './WhatsNewList'

/** Everything that has shipped, grouped by release date, with the build this device runs at the bottom. */
export default function WhatsNewPage() {
  // Reading the whole log here counts as having seen it, so no sheet repeats it afterwards.
  useEffect(() => markWhatsNewSeen(), [])
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/profile" label={t('onboarding.whatsNew.backToProfile')} />
      <h1 className="text-2xl font-bold">{t('onboarding.whatsNew.title')}</h1>
      <WhatsNewList releases={groupByRelease()} />
      <p className="text-center text-xs text-muted-foreground">{t('onboarding.whatsNew.version', { version: __APP_VERSION__ })}</p>
    </main>
  )
}
