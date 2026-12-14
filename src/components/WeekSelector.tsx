import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatWeekRange, shiftWeek } from '@/lib/weeks'
import { t } from '@/i18n/translate'

const NAV_BUTTON = 'flex size-11 items-center justify-center rounded-full disabled:opacity-30'

interface WeekSelectorProps {
  /** Monday of the shown week, as a date key. */
  weekStart: string
  /** Monday of the current week; next stops here. */
  latestWeekStart: string
  /** Monday of the oldest week with data; previous stops here. */
  earliestWeekStart: string
  onChange: (weekStart: string) => void
}

function weekHeading(weekStart: string, latestWeekStart: string): string {
  if (weekStart === latestWeekStart) return t('common.week.thisWeek')
  if (weekStart === shiftWeek(latestWeekStart, -1)) return t('common.week.lastWeek')
  return formatWeekRange(weekStart)
}

/** ‹ This week ›: steps a history view one week at a time. */
export function WeekSelector({ weekStart, latestWeekStart, earliestWeekStart, onChange }: WeekSelectorProps) {
  const heading = weekHeading(weekStart, latestWeekStart)
  return (
    <div className="flex items-center justify-between rounded-2xl bg-card px-1 py-1">
      <button type="button" aria-label={t('common.week.previous')} disabled={weekStart <= earliestWeekStart} onClick={() => onChange(shiftWeek(weekStart, -1))} className={NAV_BUTTON}>
        <ChevronLeft aria-hidden="true" className="size-5" />
      </button>
      <span aria-live="polite" className="flex flex-col items-center">
        <span className="font-semibold">{heading}</span>
        {heading !== formatWeekRange(weekStart) && <span className="text-xs text-muted-foreground">{formatWeekRange(weekStart)}</span>}
      </span>
      <button type="button" aria-label={t('common.week.next')} disabled={weekStart >= latestWeekStart} onClick={() => onChange(shiftWeek(weekStart, 1))} className={NAV_BUTTON}>
        <ChevronRight aria-hidden="true" className="size-5" />
      </button>
    </div>
  )
}
