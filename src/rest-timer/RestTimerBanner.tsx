import { useEffect, useRef, useState } from 'react'
import { REST_FINISHED_EVENT } from './rest-alert'
import { remainingSec, type RestTimerState } from './rest-timer'

const BANNER_HEIGHT_VARIABLE = '--gs-rest-banner-height'
const FLASH_DURATION_MS = 600
const TICK_INTERVAL_MS = 250

function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const intervalId = setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS)
    return () => clearInterval(intervalId)
  }, [])
  return now
}

function usePublishBannerHeight() {
  const bannerRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const root = document.documentElement
    const banner = bannerRef.current
    const publishHeight = () => root.style.setProperty(BANNER_HEIGHT_VARIABLE, `${banner?.offsetHeight ?? 0}px`)
    publishHeight()
    const observer = typeof ResizeObserver === 'undefined' || !banner ? undefined : new ResizeObserver(publishHeight)
    if (banner) observer?.observe(banner)
    return () => {
      observer?.disconnect()
      root.style.removeProperty(BANNER_HEIGHT_VARIABLE)
    }
  }, [])
  return bannerRef
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

interface RestTimerBannerProps {
  state: RestTimerState
  onAdjust: (deltaSec: number) => void
  onSkip: () => void
}

const BANNER_BUTTON_CLASS =
  'flex min-h-11 min-w-11 items-center justify-center rounded-full border border-current px-3 text-sm font-bold'

export default function RestTimerBanner({ state, onAdjust, onSkip }: RestTimerBannerProps) {
  const now = useNow()
  const bannerRef = usePublishBannerHeight()
  const remaining = remainingSec(state, now)
  const progressPercent = state.durationSec > 0 ? Math.min(100, (remaining / state.durationSec) * 100) : 0

  return (
    <section
      ref={bannerRef}
      aria-label="Rest timer"
      className="fixed inset-x-0 z-40 mx-auto flex max-w-xl flex-col gap-2 rounded-t-2xl p-3 shadow-lg lg:right-[var(--gs-floating-gap)] lg:left-auto lg:mx-0 lg:w-96 lg:rounded-2xl"
      style={{
        bottom: 'calc(var(--gs-tab-bar-height) + env(safe-area-inset-bottom) + var(--gs-floating-gap))',
        background: 'var(--gs-accent)',
        color: 'var(--gs-on-accent)',
      }}
    >
      <div
        role="progressbar"
        aria-label="Rest remaining"
        aria-valuemin={0}
        aria-valuemax={state.durationSec}
        aria-valuenow={remaining}
        className="h-1.5 overflow-hidden rounded-full bg-black/20"
      >
        <div className="h-full bg-current" style={{ width: `${progressPercent}%` }} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-3xl font-bold tabular-nums" aria-live="off">
          {formatClock(remaining)}
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={() => onAdjust(-15)} className={BANNER_BUTTON_CLASS}>
            −15s
          </button>
          <button type="button" onClick={() => onAdjust(15)} className={BANNER_BUTTON_CLASS}>
            +15s
          </button>
          <button type="button" onClick={onSkip} className={BANNER_BUTTON_CLASS}>
            Skip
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
      style={{ background: 'var(--gs-accent)', opacity: 0.85 }}
    />
  )
}
