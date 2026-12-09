import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { formatSessionDay } from '@/history/format-session'
import { useToday } from '@/lib/use-today'
import { SyncCard } from '@/sync/SyncCard'
import { InstallCard } from './InstallCard'
import { QuoteCard } from '@/motivation/QuoteCard'
import { listFinishedSessions } from '@/session/session-repo'
import { useStartWorkout } from '@/session/use-start-workout'
import { listTemplates } from '@/templates/template-repo'

const RECENT_WORKOUT_COUNT = 3
const SHORTCUTS = [
  { to: '/journal', label: 'Journal' },
  { to: '/help', label: 'Help' },
  { to: '/settings', label: 'Settings' },
]

async function loadHome() {
  return {
    templates: await listTemplates(db),
    recentSessions: (await listFinishedSessions(db)).slice(0, RECENT_WORKOUT_COUNT),
  }
}

export default function HomePage() {
  const home = useLiveQuery(loadHome, [])
  const today = useToday()
  const { requestStart, openTemplate, dialog } = useStartWorkout()
  if (home === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-3xl">
      <h1 className="text-2xl font-bold">Start</h1>
      <button
        type="button"
        onClick={() => requestStart()}
        className="min-h-14 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
      >
        Start empty workout
      </button>
      <InstallCard />
      <SyncCard />
      <QuoteCard seed={today} />
      <section aria-label="Templates" className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Templates</h2>
          <Link to="/templates" className="flex min-h-11 items-center text-sm underline">
            Edit templates
          </Link>
        </div>
        {home.templates.length === 0 && <p className="text-muted-foreground">No templates yet</p>}
        <ul className="flex flex-col gap-2 lg:grid lg:grid-cols-2">
          {home.templates.map((template) => (
            <li key={template.id}>
              <button
                type="button"
                onClick={() => openTemplate(template.id)}
                className="flex min-h-14 w-full items-center justify-between rounded-xl border border-border bg-card px-4 text-left"
              >
                <span className="font-medium">{template.name}</span>
                <span className="text-sm text-muted-foreground">
                  {template.exercises.length} {template.exercises.length === 1 ? 'exercise' : 'exercises'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <nav aria-label="Shortcuts" className="grid grid-cols-3 gap-2">
        {SHORTCUTS.map(({ to, label }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-2 text-sm font-medium"
          >
            {label}
          </Link>
        ))}
      </nav>
      {home.recentSessions.length > 0 && (
        <section aria-label="Recent workouts" className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Recent workouts</h2>
          <ul className="flex flex-col gap-2 lg:grid lg:grid-cols-3">
            {home.recentSessions.map(({ session }) => (
              <li key={session.id}>
                <Link
                  to={`/history/${session.id}`}
                  className="flex min-h-14 flex-col justify-center rounded-xl border border-border bg-card px-4"
                >
                  <span className="font-medium">{session.name}</span>
                  <span className="text-sm text-muted-foreground">{formatSessionDay(session.startedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {dialog}
    </main>
  )
}
