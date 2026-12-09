import { useLiveQuery } from 'dexie-react-hooks'
import { History as HistoryIcon } from 'lucide-react'
import { Link } from 'react-router'
import { WorkoutHeader } from '@/workout/WorkoutTabs'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { listFinishedSessions, type FinishedSessionSummary } from '@/session/session-repo'
import { getSetting } from '@/settings/settings-repo'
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

function SessionRow({ summary, unit }: { summary: FinishedSessionSummary; unit: WeightUnit }) {
  const { session } = summary
  return (
    <li>
      <Link
        to={`/history/${session.id}`}
        className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2"
      >
        <span className="flex flex-col">
          <span className="font-medium">{session.name}</span>
          <span className="text-sm text-muted-foreground">{formatSessionDay(session.startedAt)}</span>
        </span>
        <span className="flex flex-col items-end text-sm tabular-nums">
          <span>{formatDurationMinutes(summary.durationMs)}</span>
          <span className="text-muted-foreground">{formatVolume(summary.volumeKg, unit)}</span>
        </span>
      </Link>
    </li>
  )
}

export default function HistoryPage() {
  const history = useLiveQuery(loadHistory, [])
  if (history === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <WorkoutHeader />
      {history.sessions.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <HistoryIcon aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="font-medium">No workouts yet</p>
          <p className="text-sm text-muted-foreground">Finished workouts show up here with their sets, volume and records.</p>
          <Link to="/workout" className="flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground">
            Start a workout
          </Link>
        </div>
      )}
      {history.sessions.length > 0 && <HistoryCalendar sessions={history.sessions} now={history.now} />}
      {groupByMonth(history.sessions).map(([heading, sessions]) => (
        <section key={heading} aria-label={heading} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{heading}</h2>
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
