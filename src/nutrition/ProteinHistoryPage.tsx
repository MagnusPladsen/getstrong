import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { BackButton } from '@/components/BackButton'
import type { JournalEntry } from '@/db/types'
import { WeekSelector } from '@/components/WeekSelector'
import { useSwipePaging, type PageDirection } from '@/gestures/use-swipe-paging'
import { isDateKey } from '@/journal/journal-repo'
import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'
import { intlLocale, t } from '@/i18n/translate'
import { shiftWeek, weekStartKey } from '@/lib/weeks'
import { loadProteinData } from './protein-data'
import { summarizeProteinWeek, type ProteinDay } from './protein-week'

function parseDay(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** One day's protein. Past days open that day's journal entry, where its food can be changed. */
function DayRow({ day, targetGrams, scaleGrams }: { day: ProteinDay; targetGrams?: number; scaleGrams: number }) {
  const date = parseDay(day.date)
  const isOnTarget = targetGrams !== undefined && day.grams >= targetGrams
  const locale = intlLocale()
  const content = (
    <>
      <span className="flex w-16 shrink-0 flex-col">
        <span className="font-medium">{date.toLocaleDateString(locale, { weekday: 'short' })}</span>
        <span className="text-xs text-muted-foreground">{date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</span>
      </span>
      <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
        <span className={cn('block h-full rounded-full', isOnTarget ? 'bg-primary' : 'bg-primary/50')} style={{ width: `${Math.min(100, (day.grams / scaleGrams) * 100)}%` }} />
      </span>
      <span className="w-14 text-right text-sm font-medium">{day.isUpcoming ? '–' : t('nutrition.grams', { grams: day.grams })}</span>
    </>
  )
  if (day.isUpcoming) return <li className="flex min-h-12 items-center gap-3 py-2 opacity-40">{content}</li>
  return (
    <li>
      <Link to={`/journal/${day.date}`} className="-mx-2 flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 active:bg-secondary">
        {content}
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  )
}

/** The Monday of the oldest week with food logged, or the shown week when nothing is older. */
function earliestWeekStartOf(entries: JournalEntry[] | undefined, weekStart: string): string {
  const loggedDates = (entries ?? []).filter((entry) => entry.foods?.length).map((entry) => entry.date).sort()
  return loggedDates.length > 0 && loggedDates[0] < weekStart ? weekStartKey(loggedDates[0]) : weekStart
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex flex-col rounded-2xl bg-card p-4">
      <span className="font-display text-2xl font-bold">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </span>
  )
}

/** Protein per day for one week, stepped with ‹ › or a sideways swipe. */
export default function ProteinHistoryPage() {
  const today = useToday()
  const [params, setParams] = useSearchParams()
  const data = useLiveQuery(loadProteinData, [])
  const latestWeekStart = weekStartKey(today)
  const requested = params.get('week') ?? ''
  const weekStart = isDateKey(requested) && requested <= latestWeekStart ? weekStartKey(requested) : latestWeekStart
  const earliestWeekStart = earliestWeekStartOf(data?.entries, weekStart)
  const showWeek = (next: string) => setParams({ week: next }, { replace: true })
  const paging = useSwipePaging({
    onPrevious: () => showWeek(shiftWeek(weekStart, -1)),
    onNext: () => showWeek(shiftWeek(weekStart, 1)),
    canGoPrevious: weekStart > earliestWeekStart,
    canGoNext: weekStart < latestWeekStart,
  })
  if (data === undefined) return null

  function handleWeekChange(next: string, direction: PageDirection) {
    showWeek(next)
    paging.slideIn(direction)
  }

  const week = summarizeProteinWeek(data.entries, weekStart, today, data.targetGrams)
  const scaleGrams = Math.max(data.targetGrams ?? 0, ...week.days.map((day) => day.grams), 1)

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 overflow-x-clip p-4">
      <BackButton fallback="/journal" label={t('journal.page.title')} />
      <h1 className="text-2xl font-bold">{t('nutrition.history.title')}</h1>
      <WeekSelector
        weekStart={weekStart}
        latestWeekStart={latestWeekStart}
        earliestWeekStart={earliestWeekStart}
        onChange={handleWeekChange}
      />
      <div ref={paging.ref} className="flex flex-col gap-6">
        <section aria-label={t('nutrition.history.summaryLabel')} className="grid grid-cols-2 gap-2">
          <Stat value={t('nutrition.grams', { grams: week.averageGrams })} label={t('nutrition.history.average')} />
          <Stat
            value={data.targetGrams === undefined ? '–' : t('nutrition.history.daysOnTarget', { onTarget: week.daysOnTarget, counted: week.daysCounted })}
            label={data.targetGrams === undefined ? t('nutrition.history.noTarget') : t('nutrition.history.daysAt', { grams: data.targetGrams })}
          />
        </section>
        <ul aria-label={t('nutrition.history.perDayLabel')} className="flex flex-col">
          {week.days.map((day) => <DayRow key={day.date} day={day} targetGrams={data.targetGrams} scaleGrams={scaleGrams} />)}
        </ul>
      </div>
      {data.targetGrams === undefined && (
        <Link to="/protein" className="flex min-h-11 items-center text-sm font-semibold text-primary">
          {t('nutrition.history.calculateTarget')}
        </Link>
      )}
    </main>
  )
}
