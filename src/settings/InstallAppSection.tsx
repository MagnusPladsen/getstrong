import { useState } from 'react'
import { detectInstallPlatform, readPlatformSignals } from '@/pwa/install-platform'
import { AndroidInstallSteps, IosInstallSteps } from '@/pwa/InstallSteps'
import { useInstallPrompt } from '@/pwa/use-install-prompt'

interface InstallAppSectionProps {
  actionButtonClass: string
}

export default function InstallAppSection({ actionButtonClass }: InstallAppSectionProps) {
  const [platform] = useState(() => detectInstallPlatform(readPlatformSignals()))
  const { canPrompt, promptInstall } = useInstallPrompt()

  if (platform === 'installed') {
    return <p className="text-sm text-muted-foreground">GetStrong is installed on this device.</p>
  }
  if (platform === 'ios') return <IosInstallSteps />
  if (canPrompt) {
    return (
      <button type="button" className={actionButtonClass} onClick={() => void promptInstall()}>
        Install app
      </button>
    )
  }
  if (platform === 'android') return <AndroidInstallSteps />
  return (
    <p className="text-sm text-muted-foreground">
      Use your browser’s menu and choose “Install app” or “Add to Home screen”. In Chrome or Edge it may be the
      install icon in the address bar. Some desktop browsers can’t install web apps.
    </p>
  )
}
