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

/** Full-screen story: tap the left third to go back, the rest to go forward, hold to pause. */
export function StoryPlayer({ label, caption, slideKeys, renderSlide, startIndex, onClose }: StoryPlayerProps) {
  const [isHolding, setIsHolding] = useState(false)
  const holdTimer = useRef<number | undefined>(undefined)
  const wasHold = useRef(false)
  const closeButton = useRef<HTMLButtonElement>(null)
  const handleEnd = useCallback(() => onClose(), [onClose])
  const { index, progress, goTo } = useStoryTimer(slideKeys.length, startIndex, isHolding, handleEnd)
  useEffect(() => {
    closeButton.current?.focus()
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  function handlePointerDown() {
    wasHold.current = false
    holdTimer.current = window.setTimeout(() => {
      wasHold.current = true
      setIsHolding(true)
    }, HOLD_MS)
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    window.clearTimeout(holdTimer.current)
    setIsHolding(false)
    if (wasHold.current) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const isBack = event.clientX - bounds.left < bounds.width * BACK_ZONE
    if (isBack) goTo(index - 1)
    else if (index === slideKeys.length - 1) onClose()
    else goTo(index + 1)
  }

  function handlePointerCancel() {
    window.clearTimeout(holdTimer.current)
    setIsHolding(false)
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-[60] flex flex-col bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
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
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerCancel}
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
            onClick={() => (index === slideKeys.length - 1 ? onClose() : goTo(index + 1))}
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
