import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { formatSessionDay } from '@/history/format-session'
import { useToday } from '@/lib/use-today'
import { pickStartTemplates } from './start-templates'
import { StartTips } from './StartTips'
import { HowItWorksCard } from './HowItWorksCard'
import { WhatsNewBanner } from './WhatsNewBanner'
import { ProteinTodayCard } from '@/nutrition/ProteinTodayCard'
import { popularTemplateIds } from '@/community/community-stats'
import { PopularBadge } from '@/community/PopularBadge'
import { PopularExercises } from '@/community/PopularExercises'
import { useCommunityStats } from '@/community/use-community-stats'
import { QuoteCard } from '@/motivation/QuoteCard'
import { listFinishedSessions } from '@/session/session-repo'
import { useStartWorkout } from '@/session/use-start-workout'
import { listTemplates } from '@/templates/template-repo'

const RECENT_WORKOUT_COUNT = 3

async function loadHome() {
  const templates = await listTemplates(db)
  return {
    templates: pickStartTemplates(templates, await db.sessions.toArray()),
    templateCount: templates.length,
    recentSessions: (await listFinishedSessions(db)).slice(0, RECENT_WORKOUT_COUNT),
  }
}

export default function HomePage() {
  const home = useLiveQuery(loadHome, [])
  const today = useToday()
  const { requestStart, openTemplate, dialog } = useStartWorkout()
  const community = useCommunityStats()
  if (home === undefined) return null
  const popularIds = popularTemplateIds(community ?? null)

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-3xl">
      <h1 className="text-2xl font-bold">Workout</h1>
      <WhatsNewBanner />
      {home.recentSessions.length === 0 && <HowItWorksCard />}
      <button
        type="button"
        onClick={() => requestStart()}
        className="min-h-14 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
      >
        Start empty workout
      </button>
      <section aria-label="Templates" className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Templates</h2>
          <Link to="/templates" className="flex min-h-11 items-center text-sm font-medium text-primary">
            All templates ({home.templateCount})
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
                <span className="flex items-center gap-2 font-medium">
                  {template.name}
                  {popularIds.has(template.id) && <PopularBadge />}
                </span>
                <span className="shrink-0 text-sm text-muted-foreground">
                  {template.exercises.length} {template.exercises.length === 1 ? 'exercise' : 'exercises'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <ProteinTodayCard placement="home" />
      <StartTips />
      {community && <PopularExercises items={community.exercises} />}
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
      <QuoteCard seed={today} />
      {dialog}
    </main>
  )
}
