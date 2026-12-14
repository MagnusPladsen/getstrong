import { Download, X } from 'lucide-react'
import { useState } from 'react'
import { detectInstallPlatform, readPlatformSignals } from '@/pwa/install-platform'
import { AndroidInstallSteps, IosInstallSteps } from '@/pwa/InstallSteps'
import { useInstallPrompt } from '@/pwa/use-install-prompt'
import { t } from '@/i18n/translate'
import { dismissInstallTip } from './install-tip'

/** Offers to install GetStrong on iPhone and Android when it runs in the browser. */
export function InstallCard({ onDismiss }: { onDismiss: () => void }) {
  const [platform] = useState(() => detectInstallPlatform(readPlatformSignals()))
  const [isShowingSteps, setIsShowingSteps] = useState(false)
  const { canPrompt, promptInstall } = useInstallPrompt()

  function handleInstall() {
    if (canPrompt) void promptInstall()
    else setIsShowingSteps(true)
  }

  function handleDismiss() {
    dismissInstallTip()
    onDismiss()
  }

  return (
    <section aria-labelledby="install-card-title" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <Download aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="flex flex-1 flex-col gap-1">
          <h2 id="install-card-title" className="font-semibold">{t('home.install.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('home.install.text')}</p>
        </div>
        <button
          type="button"
          aria-label={t('home.install.hide')}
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
          {t('home.install.button')}
        </button>
      )}
    </section>
  )
}
