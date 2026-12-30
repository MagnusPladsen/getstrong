import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { useSwipePaging, type PageDirection } from '@/gestures/use-swipe-paging'
import type { FinishedSessionSummary } from '@/session/session-repo'
import { toDateKey } from '@/lib/dates'
import { intlLocale, t } from '@/i18n/translate'
import { workoutDisplayName } from '@/templates/template-display-name'
import { buildMonthGrid, compareMonths, monthOf, shiftMonth, type MonthCursor } from './calendar'
import { formatMonthHeading } from './format-session'

const DAYS_PER_WEEK = 7
const NAV_BUTTON = 'flex size-11 items-center justify-center rounded-full active:bg-secondary disabled:opacity-30'

function groupByDay(sessions: FinishedSessionSummary[]): Map<string, FinishedSessionSummary[]> {
  const byDay = new Map<string, FinishedSessionSummary[]>()
  for (const summary of sessions) {
    const key = toDateKey(new Date(summary.session.startedAt))
    byDay.set(key, [...(byDay.get(key) ?? []), summary])
  }
  return byDay
}

/** One-letter weekday names, Monday first (1 January 2024 was a Monday). */
function weekdayInitials(): string[] {
  const format = new Intl.DateTimeFormat(intlLocale(), { weekday: 'narrow' })
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => format.format(new Date(2024, 0, 1 + index)))
}

function describeDay(dayKey: string, sessions: FinishedSessionSummary[]): string {
  const day = new Date(`${dayKey}T12:00`).toLocaleDateString(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long' })
  return t('history.calendar.day', { day, names: sessions.map((summary) => workoutDisplayName(summary.session)).join(', ') })
}

interface HistoryCalendarProps {
  sessions: FinishedSessionSummary[]
  now: number
  /** The month on show. The list under the calendar starts at the same month. */
  cursor: MonthCursor
  onCursorChange: (cursor: MonthCursor) => void
}

/** A month of training days. Step through months with the arrows or by swiping the grid sideways. */
export function HistoryCalendar({ sessions, now, cursor, onCursorChange }: HistoryCalendarProps) {
  const latest = monthOf(now)
  const earliest = monthOf(Math.min(...sessions.map((summary) => summary.session.startedAt), now))
  const byDay = groupByDay(sessions)
  const todayKey = toDateKey(new Date(now))
  const heading = formatMonthHeading(new Date(cursor.year, cursor.month, 1).getTime())
  const canGoPrevious = compareMonths(cursor, earliest) > 0
  const canGoNext = compareMonths(cursor, latest) < 0
  const paging = useSwipePaging({
    onPrevious: () => onCursorChange(shiftMonth(cursor, -1)),
    onNext: () => onCursorChange(shiftMonth(cursor, 1)),
    canGoPrevious,
    canGoNext,
  })

  function step(direction: PageDirection) {
    onCursorChange(shiftMonth(cursor, direction === 'next' ? 1 : -1))
    paging.slideIn(direction)
  }

  return (
    <section data-no-swipe aria-label={t('history.calendar.label')} className="flex flex-col gap-2 overflow-hidden rounded-xl border border-border bg-card p-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label={t('history.calendar.previous')}
          disabled={!canGoPrevious}
          onClick={() => step('previous')}
          className={NAV_BUTTON}
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <h2 aria-live="polite" className="font-semibold">{heading}</h2>
        <button
          type="button"
          aria-label={t('history.calendar.next')}
          disabled={!canGoNext}
          onClick={() => step('next')}
          className={NAV_BUTTON}
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div ref={paging.ref} className="grid grid-cols-7 gap-1 text-center text-sm tabular-nums">
        {weekdayInitials().map((weekday, index) => (
          <span key={index} aria-hidden="true" className="text-xs text-muted-foreground">{weekday}</span>
        ))}
        {buildMonthGrid(cursor).map((dayKey, index) => {
          if (!dayKey) return <span key={`blank-${index}`} />
          const daySessions = byDay.get(dayKey)
          const dayNumber = Number(dayKey.slice(-2))
          const isToday = dayKey === todayKey
          if (!daySessions) {
            return (
              <span key={dayKey} className={`flex aspect-square items-center justify-center rounded-full ${isToday ? 'border border-border' : 'text-muted-foreground'}`}>
                {dayNumber}
              </span>
            )
          }
          return (
            <Link
              key={dayKey}
              to={`/history/${daySessions[0].session.id}`}
              aria-label={describeDay(dayKey, daySessions)}
              className="flex aspect-square items-center justify-center rounded-full bg-primary font-bold text-primary-foreground"
            >
              {dayNumber}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
