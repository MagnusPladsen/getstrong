import { t } from '@/i18n/translate'

export function IosInstallSteps() {
  return (
    <ol className="list-decimal space-y-1 pl-5 text-sm">
      <li>{t('pwa.iosSteps.safari')}</li>
      <li>{t('pwa.iosSteps.share')}</li>
      <li>{t('pwa.iosSteps.add')}</li>
    </ol>
  )
}

export function AndroidInstallSteps() {
  return (
    <ol className="list-decimal space-y-1 pl-5 text-sm">
      <li>{t('pwa.androidSteps.chrome')}</li>
      <li>{t('pwa.androidSteps.menu')}</li>
      <li>{t('pwa.androidSteps.install')}</li>
    </ol>
  )
}
