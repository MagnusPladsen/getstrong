import { useState } from 'react'
import { detectInstallPlatform, readPlatformSignals } from '@/pwa/install-platform'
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
  if (platform === 'ios') {
    return (
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Open this page in Safari.</li>
        <li>Tap the Share button.</li>
        <li>Choose “Add to Home Screen”, then tap Add.</li>
      </ol>
    )
  }
  if (canPrompt) {
    return (
      <button type="button" className={actionButtonClass} onClick={() => void promptInstall()}>
        Install app
      </button>
    )
  }
  return (
    <p className="text-sm text-muted-foreground">
      Use your browser’s menu and choose “Install app” or “Add to Home screen”. In Chrome or Edge it may be the
      install icon in the address bar. Some desktop browsers can’t install web apps.
    </p>
  )
}
