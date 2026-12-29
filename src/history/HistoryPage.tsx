import { useLiveQuery } from 'dexie-react-hooks'
import { History as HistoryIcon } from 'lucide-react'
import { Link } from 'react-router'
import { StartOrResumeLink } from '@/session/StartOrResumeLink'
import { WorkoutHeader } from '@/workout/WorkoutTabs'
import { db } from '@/db/db'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { t } from '@/i18n/translate'
import { showToast } from '@/lib/toast'
import type { WeightUnit } from '@/lib/units'
import { workoutDisplayName } from '@/templates/template-display-name'
import { listFinishedSessions, type FinishedSessionSummary } from '@/session/session-repo'
import { getSetting } from '@/settings/settings-repo'
import { confirmDeleteWorkout } from './delete-workout'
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

export default function HistoryPage() {
  const history = useLiveQuery(loadHistory, [])
  if (history === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <WorkoutHeader />
      {history.sessions.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <HistoryIcon aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="font-medium">{t('history.empty.title')}</p>
          <p className="text-sm text-muted-foreground">{t('history.empty.text')}</p>
          <StartOrResumeLink />
        </div>
      )}
      {history.sessions.length > 0 && <HistoryCalendar sessions={history.sessions} now={history.now} />}
      {groupByMonth(history.sessions).map(([heading, sessions]) => (
        <section key={heading} aria-label={heading} className="flex flex-col gap-2">
          <h2 className="sticky top-[env(safe-area-inset-top)] z-10 -mx-4 bg-background/95 px-4 py-2 text-lg font-semibold backdrop-blur-sm">{heading}</h2>
          <ul className="flex flex-col gap-2">
            {sessions.map((summary) => (
              <SessionRow key={summary.session.id} summary={summary} unit={history.unit} />
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
