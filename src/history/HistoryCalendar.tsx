import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { FinishedSessionSummary } from '@/session/session-repo'
import { toDateKey } from '@/lib/dates'
import { buildMonthGrid, compareMonths, monthOf, shiftMonth, type MonthCursor } from './calendar'
import { formatMonthHeading } from './format-session'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const NAV_BUTTON = 'flex size-11 items-center justify-center rounded-full disabled:opacity-30'

function groupByDay(sessions: FinishedSessionSummary[]): Map<string, FinishedSessionSummary[]> {
  const byDay = new Map<string, FinishedSessionSummary[]>()
  for (const summary of sessions) {
    const key = toDateKey(new Date(summary.session.startedAt))
    byDay.set(key, [...(byDay.get(key) ?? []), summary])
  }
  return byDay
}

function describeDay(dayKey: string, sessions: FinishedSessionSummary[]): string {
  const day = new Date(`${dayKey}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  return `${day}: ${sessions.map((summary) => summary.session.name).join(', ')}`
}

interface HistoryCalendarProps {
  sessions: FinishedSessionSummary[]
  now: number
}

export function HistoryCalendar({ sessions, now }: HistoryCalendarProps) {
  const latest = monthOf(now)
  const earliest = monthOf(Math.min(...sessions.map((summary) => summary.session.startedAt), now))
  const [cursor, setCursor] = useState<MonthCursor>(latest)
  const byDay = groupByDay(sessions)
  const todayKey = toDateKey(new Date(now))
  const heading = formatMonthHeading(new Date(cursor.year, cursor.month, 1).getTime())

  return (
    <section aria-label="Calendar" className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          disabled={compareMonths(cursor, earliest) <= 0}
          onClick={() => setCursor(shiftMonth(cursor, -1))}
          className={NAV_BUTTON}
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <h2 aria-live="polite" className="font-semibold">{heading}</h2>
        <button
          type="button"
          aria-label="Next month"
          disabled={compareMonths(cursor, latest) >= 0}
          onClick={() => setCursor(shiftMonth(cursor, 1))}
          className={NAV_BUTTON}
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm tabular-nums">
        {WEEKDAYS.map((weekday, index) => (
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
