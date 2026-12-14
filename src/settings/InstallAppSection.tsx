import { useState } from 'react'
import { detectInstallPlatform, readPlatformSignals } from '@/pwa/install-platform'
import { AndroidInstallSteps, IosInstallSteps } from '@/pwa/InstallSteps'
import { useInstallPrompt } from '@/pwa/use-install-prompt'
import { t } from '@/i18n/translate'

interface InstallAppSectionProps {
  actionButtonClass: string
}

export default function InstallAppSection({ actionButtonClass }: InstallAppSectionProps) {
  const [platform] = useState(() => detectInstallPlatform(readPlatformSignals()))
  const { canPrompt, promptInstall } = useInstallPrompt()

  if (platform === 'installed') {
    return <p className="text-sm text-muted-foreground">{t('settings.install.installed')}</p>
  }
  if (platform === 'ios') return <IosInstallSteps />
  if (canPrompt) {
    return (
      <button type="button" className={actionButtonClass} onClick={() => void promptInstall()}>
        {t('settings.install.button')}
      </button>
    )
  }
  if (platform === 'android') return <AndroidInstallSteps />
  return <p className="text-sm text-muted-foreground">{t('settings.install.otherBrowser')}</p>
}
