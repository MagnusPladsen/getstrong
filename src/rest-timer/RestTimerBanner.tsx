import { useEffect, useState } from 'react'
import { REST_FINISHED_EVENT } from './rest-alert'
import { remainingSec, type RestTimerState } from './rest-timer'
import { t } from '@/i18n/translate'
import { formatDuration } from '@/lib/parse-number'
import { useNow } from '@/lib/use-now'
import { usePublishedHeight } from '@/lib/use-published-height'
import { cn } from '@/lib/utils'

const BANNER_HEIGHT_VARIABLE = '--gs-rest-banner-height'
const FLASH_DURATION_MS = 600
const TICK_INTERVAL_MS = 250

interface RestTimerBannerProps {
  state: RestTimerState
  onAdjust: (deltaSec: number) => void
  onSkip: () => void
  /**
   * `sheet`: the banner is the bottom edge of the phone's workout drawer and travels with it.
   * It is then mounted also while the drawer is minimised (below the screen), so it can come back up with the sheet.
   */
  placement?: 'screen' | 'sheet'
  /** False while the banner is out of sight: it then keeps no room on screen. */
  isOnScreen?: boolean
}

const BANNER_BUTTON_CLASS =
  'flex min-h-11 min-w-11 items-center justify-center rounded-full border border-current px-3 text-sm font-bold whitespace-nowrap max-[359px]:px-2.5'

export default function RestTimerBanner({ state, onAdjust, onSkip, placement = 'screen', isOnScreen = true }: RestTimerBannerProps) {
  const now = useNow(TICK_INTERVAL_MS)
  const bannerRef = usePublishedHeight<HTMLElement>(BANNER_HEIGHT_VARIABLE, isOnScreen)
  const remaining = remainingSec(state, now)
  const progressPercent = state.durationSec > 0 ? Math.min(100, (remaining / state.durationSec) * 100) : 0

  return (
    <section
      ref={bannerRef}
      aria-label={t('restTimer.banner.label')}
      className={cn(
        'mx-auto flex max-w-xl flex-col gap-2 rounded-t-2xl p-3 shadow-lg',
        placement === 'sheet' ? 'gs-rest-banner-in-sheet absolute inset-x-0 bottom-0' : 'gs-rest-banner fixed inset-x-0 z-40 lg:right-[var(--gs-floating-gap)] lg:left-auto lg:mx-0 lg:w-96 lg:rounded-2xl',
      )}
      style={{
        background: 'var(--gs-rest)',
        color: 'var(--gs-on-rest)',
      }}
    >
      <div
        role="progressbar"
        aria-label={t('restTimer.banner.remaining')}
        aria-valuemin={0}
        aria-valuemax={state.durationSec}
        aria-valuenow={remaining}
        className="h-1.5 overflow-hidden rounded-full bg-black/20"
      >
        <div className="h-full bg-current" style={{ width: `${progressPercent}%` }} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-3xl leading-none font-bold tabular-nums min-[360px]:text-4xl" aria-live="off">
          {formatDuration(remaining)}
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={() => onAdjust(-15)} className={BANNER_BUTTON_CLASS}>
            {t('restTimer.banner.minus15')}
          </button>
          <button type="button" onClick={() => onAdjust(15)} className={BANNER_BUTTON_CLASS}>
            {t('restTimer.banner.plus15')}
          </button>
          <button type="button" onClick={onSkip} className={BANNER_BUTTON_CLASS}>
            {t('restTimer.banner.skip')}
          </button>
        </div>
      </div>
    </section>
  )
}

export function RestFlash() {
  const [isFlashing, setIsFlashing] = useState(false)

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined
    function handleFinished() {
      setIsFlashing(true)
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => setIsFlashing(false), FLASH_DURATION_MS)
    }
    window.addEventListener(REST_FINISHED_EVENT, handleFinished)
    return () => {
      window.removeEventListener(REST_FINISHED_EVENT, handleFinished)
      clearTimeout(timeoutId)
    }
  }, [])

  if (!isFlashing) return null
  return (
    <div
      data-testid="rest-flash"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
      style={{ background: 'var(--gs-rest)', opacity: 0.85 }}
    />
  )
}
