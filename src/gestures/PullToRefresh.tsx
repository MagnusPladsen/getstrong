import { ArrowDown, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { t } from '@/i18n/translate'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/utils'

const DIRECTION_LOCK_PX = 8
/** The finger travels twice as far as the spinner, so the pull feels weighted. */
const PULL_RESISTANCE = 0.5
const TRIGGER_PX = 64
const MAX_PULL_PX = 96
const HIDDEN_OFFSET_PX = -56
const SETTLE_MS = 220
const MIN_REFRESH_MS = 600

type Phase = 'idle' | 'pulling' | 'armed' | 'refreshing'

interface PullToRefreshProps {
  /** Loads fresh data. The spinner stays until it settles. */
  onRefresh: () => void | Promise<unknown>
  isDisabled?: boolean
}

/** True when the touch began in something that scrolls by itself and isn't at its top, or while a sheet or the workout drawer is open. */
function isScrollTaken(target: EventTarget | null): boolean {
  if (window.scrollY > 0 || document.documentElement.style.overflow === 'hidden') return true
  if (document.documentElement.hasAttribute('data-workout-full-screen')) return true
  let node = target instanceof HTMLElement ? target : null
  while (node && node !== document.body) {
    if (node.scrollTop > 0) return true
    node = node.parentElement
  }
  return false
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Pull down from the top of a page to reload it, for pages that read from the network: an installed
 * app has no browser reload button. It only starts when the page is scrolled to the very top, and
 * shows a round spinner that drops in from the top edge.
 */
export function PullToRefresh({ onRefresh, isDisabled = false }: PullToRefreshProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const indicatorRef = useRef<HTMLDivElement>(null)
  const arrowRef = useRef<HTMLSpanElement>(null)
  const onRefreshRef = useRef(onRefresh)
  useEffect(() => {
    onRefreshRef.current = onRefresh
  })

  useEffect(() => {
    if (isDisabled) return
    let start: { x: number; y: number } | undefined
    let isPulling = false
    let isRefreshing = false
    let isActive = true
    let pull = 0

    function paint(offsetPx: number, isAnimated: boolean) {
      const indicator = indicatorRef.current
      if (!indicator) return
      pull = offsetPx
      indicator.style.transition = isAnimated ? `transform ${SETTLE_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity ${SETTLE_MS}ms ease-out` : 'none'
      indicator.style.transform = `translate3d(-50%, ${offsetPx === 0 ? HIDDEN_OFFSET_PX : offsetPx - 40}px, 0)`
      indicator.style.opacity = offsetPx === 0 ? '0' : String(Math.min(1, offsetPx / (TRIGGER_PX / 2)))
      if (arrowRef.current) arrowRef.current.style.transform = `rotate(${Math.min(1, offsetPx / TRIGGER_PX) * 180}deg)`
    }

    async function refresh() {
      isRefreshing = true
      setPhase('refreshing')
      paint(TRIGGER_PX, true)
      try {
        await Promise.all([onRefreshRef.current(), wait(MIN_REFRESH_MS)])
      } catch (error) {
        console.error('Refresh failed', error)
      }
      isRefreshing = false
      if (!isActive) return
      paint(0, true)
      setPhase('idle')
    }

    function handleTouchStart(event: TouchEvent) {
      const touch = event.touches[0]
      start = undefined
      isPulling = false
      if (!touch || event.touches.length > 1 || isRefreshing || isScrollTaken(event.target)) return
      start = { x: touch.clientX, y: touch.clientY }
    }

    function handleTouchMove(event: TouchEvent) {
      const touch = event.touches[0]
      if (!start || !touch) return
      const deltaY = touch.clientY - start.y
      const deltaX = touch.clientX - start.x
      if (!isPulling) {
        if (Math.abs(deltaY) < DIRECTION_LOCK_PX && Math.abs(deltaX) < DIRECTION_LOCK_PX) return
        if (deltaY <= 0 || Math.abs(deltaX) > Math.abs(deltaY) || window.scrollY > 0) {
          start = undefined
          return
        }
        isPulling = true
        setPhase('pulling')
      }
      if (event.cancelable) event.preventDefault()
      const wasArmed = pull >= TRIGGER_PX
      paint(Math.min(MAX_PULL_PX, Math.max(0, deltaY * PULL_RESISTANCE)), false)
      const isArmed = pull >= TRIGGER_PX
      if (isArmed === wasArmed) return
      haptic('light')
      setPhase(isArmed ? 'armed' : 'pulling')
    }

    function handleTouchEnd(event: TouchEvent) {
      if (!start || !isPulling) {
        start = undefined
        return
      }
      start = undefined
      isPulling = false
      if (pull >= TRIGGER_PX && event.type !== 'touchcancel') return void refresh()
      paint(0, true)
      setPhase('idle')
    }

    document.addEventListener('touchstart', handleTouchStart, { passive: true })
    document.addEventListener('touchmove', handleTouchMove, { passive: false })
    document.addEventListener('touchend', handleTouchEnd)
    document.addEventListener('touchcancel', handleTouchEnd)
    return () => {
      isActive = false
      document.removeEventListener('touchstart', handleTouchStart)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
      document.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [isDisabled])

  const isRefreshing = phase === 'refreshing'
  return (
    <div
      ref={indicatorRef}
      data-phase={phase}
      className="pointer-events-none fixed left-1/2 top-[var(--gs-safe-top)] z-40 flex size-10 items-center justify-center rounded-full border border-border bg-card text-primary opacity-0 shadow-lg lg:left-[calc(50%+var(--gs-sidebar-width)/2)]"
      style={{ transform: `translate3d(-50%, ${HIDDEN_OFFSET_PX}px, 0)` }}
    >
      {isRefreshing ? (
        <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
      ) : (
        <span ref={arrowRef} aria-hidden="true" className={cn('flex transition-colors', phase === 'armed' ? 'text-primary' : 'text-muted-foreground')}>
          <ArrowDown className="size-5" />
        </span>
      )}
      <span role="status" className="sr-only">
        {isRefreshing ? t('common.refreshing') : ''}
      </span>
    </div>
  )
}
