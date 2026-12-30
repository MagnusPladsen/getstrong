import { useLiveQuery } from 'dexie-react-hooks'
import { History as HistoryIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { StartOrResumeLink } from '@/session/StartOrResumeLink'
import { GuidedStartEntry } from '@/workout/guided/GuidedStartEntry'
import { WorkoutTabPage } from '@/workout/WorkoutTabs'
import { keepLeftSwipes } from '@/workout/use-workout-tab-swipe'
import { db } from '@/db/db'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { t } from '@/i18n/translate'
import { showToast } from '@/lib/toast'
import type { WeightUnit } from '@/lib/units'
import { workoutDisplayName } from '@/templates/template-display-name'
import { listFinishedSessions, type FinishedSessionSummary } from '@/session/session-repo'
import { getSetting } from '@/settings/settings-repo'
import { confirmDeleteWorkout } from './delete-workout'
import { compareMonths, monthOf, type MonthCursor } from './calendar'
import { HistoryCalendar } from './HistoryCalendar'
import { formatDurationMinutes, formatMonthHeading, formatSessionDay, formatVolume } from './format-session'

interface HistoryData {
  sessions: FinishedSessionSummary[]
  unit: WeightUnit
  now: number
}

async function loadHistory(): Promise<HistoryData> {
  return {
    sessions: await listFinishedSessions(db),
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    now: Date.now(),
  }
}

function groupByMonth(sessions: FinishedSessionSummary[]): [string, FinishedSessionSummary[]][] {
  const groups = new Map<string, FinishedSessionSummary[]>()
  for (const summary of sessions) {
    const heading = formatMonthHeading(summary.session.startedAt)
    groups.set(heading, [...(groups.get(heading) ?? []), summary])
  }
  return [...groups]
}

/** One finished workout. Swipe it left to delete it; the workout's own page has a Delete button too. */
function SessionRow({ summary, unit }: { summary: FinishedSessionSummary; unit: WeightUnit }) {
  const { session } = summary

  async function handleSwipeDelete(): Promise<boolean> {
    const isDeleted = await confirmDeleteWorkout(session.id)
    if (isDeleted) showToast(t('history.list.deleted'))
    return isDeleted
  }

  return (
    <SwipeToDelete as="li" onDelete={handleSwipeDelete} label={t('common.delete')} className="rounded-xl border border-border bg-card">
      <Link to={`/history/${session.id}`} className="flex min-h-14 items-center justify-between gap-3 bg-card px-4 py-2 active:bg-secondary">
        <span className="flex min-w-0 flex-col">
          <span className="font-medium">{workoutDisplayName(session)}</span>
          <span className="text-sm text-muted-foreground">{formatSessionDay(session.startedAt)}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end whitespace-nowrap text-sm tabular-nums">
          <span>{formatDurationMinutes(summary.durationMs)}</span>
          <span className="text-muted-foreground">{formatVolume(summary.volumeKg, unit)}</span>
        </span>
      </Link>
    </SwipeToDelete>
  )
}

/** True for workouts in the calendar's month or earlier: the list starts where the calendar is. */
function isAtOrBefore(summary: FinishedSessionSummary, cursor: MonthCursor): boolean {
  return compareMonths(monthOf(summary.session.startedAt), cursor) <= 0
}

export default function HistoryPage() {
  const history = useLiveQuery(loadHistory, [])
  const [pickedMonth, setPickedMonth] = useState<MonthCursor>()
  const cursor = pickedMonth ?? (history ? monthOf(history.now) : undefined)
  const shown = history && cursor ? history.sessions.filter((summary) => isAtOrBefore(summary, cursor)) : []

  return (
    <WorkoutTabPage>
      {history?.sessions.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <HistoryIcon aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="font-medium">{t('history.empty.title')}</p>
          <p className="text-sm text-muted-foreground">{t('history.empty.text')}</p>
          <StartOrResumeLink />
          <GuidedStartEntry className="w-full" />
        </div>
      )}
      {history && cursor && history.sessions.length > 0 && (
        <HistoryCalendar sessions={history.sessions} now={history.now} cursor={cursor} onCursorChange={setPickedMonth} />
      )}
      <div ref={keepLeftSwipes} className="flex flex-col gap-6">
        {groupByMonth(shown).map(([heading, sessions]) => (
          <section key={heading} aria-label={heading} className="flex flex-col gap-2">
            <h2 className="sticky top-[env(safe-area-inset-top)] z-10 -mx-4 flex items-baseline justify-between gap-3 bg-background/95 px-4 py-2 backdrop-blur-sm">
              <span className="text-lg font-semibold">{heading}</span>
              <span className="text-sm font-normal text-muted-foreground">{t('history.list.count', { count: sessions.length })}</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {sessions.map((summary) => (
                <SessionRow key={summary.session.id} summary={summary} unit={history?.unit ?? 'kg'} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </WorkoutTabPage>
  )
}
