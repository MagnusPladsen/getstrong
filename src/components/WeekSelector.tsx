import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useSwipePaging, type PageDirection } from '@/gestures/use-swipe-paging'
import { formatWeekRange, shiftWeek } from '@/lib/weeks'
import { t } from '@/i18n/translate'

const NAV_BUTTON = 'flex size-11 items-center justify-center rounded-full active:bg-secondary disabled:opacity-30'

interface WeekSelectorProps {
  /** Monday of the shown week, as a date key. */
  weekStart: string
  /** Monday of the current week; next stops here. */
  latestWeekStart: string
  /** Monday of the oldest week with data; previous stops here. */
  earliestWeekStart: string
  /** `direction` says which way the week moved, so the page can slide its content in from that side. */
  onChange: (weekStart: string, direction: PageDirection) => void
}

function weekHeading(weekStart: string, latestWeekStart: string): string {
  if (weekStart === latestWeekStart) return t('common.week.thisWeek')
  if (weekStart === shiftWeek(latestWeekStart, -1)) return t('common.week.lastWeek')
  return formatWeekRange(weekStart)
}

/** ‹ This week ›: steps a history view one week at a time, with the arrows or a sideways swipe on the bar. */
export function WeekSelector({ weekStart, latestWeekStart, earliestWeekStart, onChange }: WeekSelectorProps) {
  const heading = weekHeading(weekStart, latestWeekStart)
  const canGoPrevious = weekStart > earliestWeekStart
  const canGoNext = weekStart < latestWeekStart
  const paging = useSwipePaging<HTMLSpanElement>({
    onPrevious: () => onChange(shiftWeek(weekStart, -1), 'previous'),
    onNext: () => onChange(shiftWeek(weekStart, 1), 'next'),
    canGoPrevious,
    canGoNext,
  })

  function step(direction: PageDirection) {
    onChange(shiftWeek(weekStart, direction === 'next' ? 1 : -1), direction)
    paging.slideIn(direction)
  }

  return (
    <div className="flex items-center justify-between overflow-hidden rounded-2xl bg-card px-1 py-1">
      <button type="button" aria-label={t('common.week.previous')} disabled={!canGoPrevious} onClick={() => step('previous')} className={NAV_BUTTON}>
        <ChevronLeft aria-hidden="true" className="size-5" />
      </button>
      <span ref={paging.ref} aria-live="polite" className="flex min-h-11 flex-1 flex-col items-center justify-center">
        <span className="font-semibold">{heading}</span>
        {heading !== formatWeekRange(weekStart) && <span className="text-xs text-muted-foreground">{formatWeekRange(weekStart)}</span>}
      </span>
      <button type="button" aria-label={t('common.week.next')} disabled={!canGoNext} onClick={() => step('next')} className={NAV_BUTTON}>
        <ChevronRight aria-hidden="true" className="size-5" />
      </button>
    </div>
  )
}
