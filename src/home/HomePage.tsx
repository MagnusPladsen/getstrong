import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router'
import { db } from '@/db/db'
import { formatSessionDay } from '@/history/format-session'
import { useToday } from '@/lib/use-today'
import { InstallCard } from './InstallCard'
import { QuoteCard } from '@/motivation/QuoteCard'
import ElapsedTimer from '@/session/ElapsedTimer'
import { getActiveSession, listFinishedSessions } from '@/session/session-repo'
import { useStartWorkout } from '@/session/use-start-workout'
import { listTemplates } from '@/templates/template-repo'

const RECENT_WORKOUT_COUNT = 3
const SHORTCUTS = [
  { to: '/progress', label: 'Progress' },
  { to: '/journal', label: 'Journal' },
  { to: '/help', label: 'Help' },
]

async function loadHome() {
  return {
    activeSession: (await getActiveSession(db)) ?? null,
    templates: await listTemplates(db),
    recentSessions: (await listFinishedSessions(db)).slice(0, RECENT_WORKOUT_COUNT),
  }
}

export default function HomePage() {
  const navigate = useNavigate()
  const home = useLiveQuery(loadHome, [])
  const today = useToday()
  const { openTemplate, dialog } = useStartWorkout(() => navigate('/workout'))
  if (home === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-3xl">
      <h1 className="text-2xl font-bold">Home</h1>
      <InstallCard />
      <QuoteCard seed={today} />
      {home.activeSession ? (
        <Link
          to="/workout"
          className="flex min-h-16 items-center justify-between gap-3 rounded-xl bg-primary px-4 py-3 text-primary-foreground"
        >
          <span className="flex min-w-0 flex-col">
            <span className="text-sm font-medium opacity-80">Workout in progress</span>
            <span className="truncate font-semibold">{home.activeSession.name}</span>
          </span>
          <ElapsedTimer
            startedAt={home.activeSession.startedAt}
            className="font-display text-2xl font-bold tabular-nums"
          />
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => navigate('/workout')}
          className="min-h-14 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
        >
          Start workout
        </button>
      )}
      {!home.activeSession && home.templates.length > 0 && (
        <section aria-label="Templates" className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Templates</h2>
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
      )}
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
