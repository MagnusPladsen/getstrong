import { Download, X } from 'lucide-react'
import { useState } from 'react'
import { detectInstallPlatform, readPlatformSignals } from '@/pwa/install-platform'
import { AndroidInstallSteps, IosInstallSteps } from '@/pwa/InstallSteps'
import { useInstallPrompt } from '@/pwa/use-install-prompt'

const DISMISSED_KEY = 'getstrong.installCardDismissed'

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

function saveDismissed(): void {
  try {
    localStorage.setItem(DISMISSED_KEY, '1')
  } catch {
    // Without storage the card simply shows again next time.
  }
}

/** Offers to install GetStrong on iPhone and Android when it runs in the browser. */
export function InstallCard() {
  const [platform] = useState(() => detectInstallPlatform(readPlatformSignals()))
  const [isDismissed, setIsDismissed] = useState(readDismissed)
  const [isShowingSteps, setIsShowingSteps] = useState(false)
  const { canPrompt, promptInstall } = useInstallPrompt()
  const isPhone = platform === 'ios' || platform === 'android'
  if (isDismissed || !isPhone) return null

  function handleInstall() {
    if (canPrompt) void promptInstall()
    else setIsShowingSteps(true)
  }

  function handleDismiss() {
    saveDismissed()
    setIsDismissed(true)
  }

  return (
    <section aria-labelledby="install-card-title" className="flex flex-col gap-3 rounded-xl border border-primary bg-card p-4">
      <div className="flex items-start gap-3">
        <Download aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="flex flex-1 flex-col gap-1">
          <h2 id="install-card-title" className="font-semibold">Install GetStrong</h2>
          <p className="text-sm text-muted-foreground">Full screen, works offline and opens from your Home Screen.</p>
        </div>
        <button
          type="button"
          aria-label="Hide install tip"
          onClick={handleDismiss}
          className="-m-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      {isShowingSteps ? (
        platform === 'ios' ? <IosInstallSteps /> : <AndroidInstallSteps />
      ) : (
        <button
          type="button"
          onClick={handleInstall}
          className="flex min-h-11 items-center justify-center rounded-xl border border-primary px-4 font-semibold text-primary"
        >
          Install app
        </button>
      )}
    </section>
  )
}
