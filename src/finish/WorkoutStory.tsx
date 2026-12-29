import { X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { t } from '@/i18n/translate'
import type { WeightUnit } from '@/lib/units'
import { workoutDisplayName } from '@/templates/template-display-name'
import type { FinishData } from './finish-data'
import type { StorySlide } from './story-slides'
import { StorySlideView } from './StorySlides'
import { useStoryTimer } from './use-story-timer'

const HOLD_MS = 220
const BACK_ZONE = 1 / 3
/** Finger travel before a touch counts as a swipe instead of a tap or a hold. */
const MOVE_SLOP_PX = 10
const SWIPE_PX = 44
const CLOSE_PULL_PX = 110
const CLOSE_FLICK_PX_PER_MS = 0.6
const CLOSE_FLICK_MIN_PX = 40
const PULL_SHRINK_PX = 1600
const MIN_PULL_SCALE = 0.8
const PULL_OUTLINE = '0 0 0 1px var(--border), 0 -16px 48px rgb(0 0 0 / 0.5)'
const SETTLE_MS = 200

interface StoryPlayerProps {
  /** Names the dialog, e.g. "Workout story". */
  label: string
  /** Shown above the slides next to "1 of 4". */
  caption: string
  slideKeys: string[]
  renderSlide: (index: number) => ReactNode
  startIndex: number
  onClose: () => void
}

interface StoryTouch {
  pointerId: number
  startX: number
  startY: number
  startTime: number
  mode: 'undecided' | 'pullingDown' | 'sideways'
}

/**
 * Full-screen story: tap the left third to go back and the rest to go forward, or swipe sideways.
 * Hold to pause, pull down to close.
 */
export function StoryPlayer({ label, caption, slideKeys, renderSlide, startIndex, onClose }: StoryPlayerProps) {
  const [isHolding, setIsHolding] = useState(false)
  const [isPulling, setIsPulling] = useState(false)
  const holdTimer = useRef<number | undefined>(undefined)
  const wasHold = useRef(false)
  const touch = useRef<StoryTouch>(undefined)
  const frame = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const handleEnd = useCallback(() => onClose(), [onClose])
  const { index, progress, goTo } = useStoryTimer(slideKeys.length, startIndex, isHolding || isPulling, handleEnd)
  useEffect(() => {
    closeButton.current?.focus()
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  function goForward() {
    if (index === slideKeys.length - 1) onClose()
    else goTo(index + 1)
  }

  /** Moves the whole story with the finger while it is pulled down; 0 puts it back. */
  function paintPull(offsetPx: number, isAnimated: boolean) {
    const element = frame.current
    if (!element) return
    element.style.transition = isAnimated ? `transform ${SETTLE_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1), border-radius ${SETTLE_MS}ms` : 'none'
    element.style.transform = offsetPx === 0 ? '' : `translate3d(0, ${offsetPx}px, 0) scale(${Math.max(MIN_PULL_SCALE, 1 - offsetPx / PULL_SHRINK_PX)})`
    element.style.borderRadius = offsetPx === 0 ? '' : '24px'
    element.style.boxShadow = offsetPx === 0 ? '' : PULL_OUTLINE
  }

  function stopHold() {
    window.clearTimeout(holdTimer.current)
    setIsHolding(false)
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    wasHold.current = false
    touch.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, startTime: event.timeStamp, mode: 'undecided' }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    holdTimer.current = window.setTimeout(() => {
      wasHold.current = true
      setIsHolding(true)
    }, HOLD_MS)
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = touch.current
    if (!current || current.pointerId !== event.pointerId) return
    const deltaX = event.clientX - current.startX
    const deltaY = event.clientY - current.startY
    if (current.mode === 'undecided') {
      if (Math.abs(deltaX) < MOVE_SLOP_PX && Math.abs(deltaY) < MOVE_SLOP_PX) return
      window.clearTimeout(holdTimer.current)
      current.mode = deltaY > 0 && Math.abs(deltaY) > Math.abs(deltaX) ? 'pullingDown' : 'sideways'
      if (current.mode === 'pullingDown') setIsPulling(true)
    }
    if (current.mode === 'pullingDown') paintPull(Math.max(0, deltaY), false)
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const current = touch.current
    touch.current = undefined
    stopHold()
    if (!current) return
    const deltaX = event.clientX - current.startX
    const deltaY = event.clientY - current.startY
    if (current.mode === 'pullingDown') {
      setIsPulling(false)
      const velocity = deltaY / Math.max(1, event.timeStamp - current.startTime)
      if (deltaY >= CLOSE_PULL_PX || (velocity >= CLOSE_FLICK_PX_PER_MS && deltaY >= CLOSE_FLICK_MIN_PX)) return onClose()
      return paintPull(0, true)
    }
    if (current.mode === 'sideways') {
      if (Math.abs(deltaX) < SWIPE_PX || Math.abs(deltaX) < Math.abs(deltaY)) return
      if (deltaX < 0) goForward()
      else goTo(index - 1)
      return
    }
    if (wasHold.current) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const isBack = event.clientX - bounds.left < bounds.width * BACK_ZONE
    if (isBack) goTo(index - 1)
    else goForward()
  }

  function handlePointerCancel() {
    const current = touch.current
    touch.current = undefined
    stopHold()
    if (current?.mode !== 'pullingDown') return
    setIsPulling(false)
    paintPull(0, true)
  }

  return (
    <div ref={frame} role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 p-4">
        <div className="flex gap-1" aria-hidden="true">
          {slideKeys.map((slide, slideIndex) => (
            <span key={slide} className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-foreground"
                style={{ width: `${slideIndex < index ? 100 : slideIndex === index ? Math.round(progress * 100) : 0}%` }}
              />
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {caption} · {t('finish.story.position', { index: index + 1, total: slideKeys.length })}
          </p>
          <button
            ref={closeButton}
            type="button"
            aria-label={t('finish.story.close')}
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-full bg-card"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div
          className="relative flex-1 touch-none select-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onContextMenu={(event) => event.preventDefault()}
        >
          <div key={slideKeys[index]} aria-live="polite" className="h-full motion-safe:animate-[gs-slide-in_300ms_ease-out]">
            {renderSlide(index)}
          </div>
          {isHolding && (
            <span className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-full bg-foreground px-3 py-1 text-xs font-bold text-background">
              {t('finish.story.paused')}
            </span>
          )}
        </div>
        <div className="flex justify-between gap-2">
          <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0} className="min-h-11 rounded-full px-4 text-sm text-muted-foreground disabled:opacity-40">
            {t('finish.story.back')}
          </button>
          <button
            type="button"
            onClick={goForward}
            className="min-h-11 rounded-full px-4 text-sm font-semibold"
          >
            {index === slideKeys.length - 1 ? t('finish.story.done') : t('finish.story.next')}
          </button>
        </div>
      </div>
    </div>
  )
}

interface WorkoutStoryProps {
  data: FinishData
  unit: WeightUnit
  slides: StorySlide[]
  startIndex: number
  onClose: () => void
}

export function WorkoutStory({ data, unit, slides, startIndex, onClose }: WorkoutStoryProps) {
  return (
    <StoryPlayer
      label={t('finish.story.label')}
      caption={workoutDisplayName(data.session)}
      slideKeys={slides}
      renderSlide={(index) => <StorySlideView slide={slides[index]} data={data} unit={unit} />}
      startIndex={startIndex}
      onClose={onClose}
    />
  )
}
