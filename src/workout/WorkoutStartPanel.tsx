import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { popularTemplateIds } from '@/community/community-stats'
import { PopularBadge } from '@/community/PopularBadge'
import { useCommunityStats } from '@/community/use-community-stats'
import { HowItWorksCard } from '@/home/HowItWorksCard'
import { listRecentWorkouts } from '@/home/recent-workouts'
import { pickStartTemplates } from '@/home/start-templates'
import { useRepeatWorkout } from '@/home/use-repeat-workout'
import { useStartWorkout } from '@/session/use-start-workout'
import { listTemplates } from '@/templates/template-repo'
import { templateDisplayName } from '@/templates/template-display-name'
import { t } from '@/i18n/translate'
import { RecentWorkouts } from './RecentWorkouts'
import { WorkoutHeader } from './WorkoutTabs'

const RECENT_WORKOUT_COUNT = 3

async function loadStartPanel() {
  const [templates, sessions, recentWorkouts] = await Promise.all([
    listTemplates(db),
    db.sessions.toArray(),
    listRecentWorkouts(db, RECENT_WORKOUT_COUNT),
  ])
  return {
    recentWorkouts,
    templates: pickStartTemplates(templates, sessions),
    templateCount: templates.length,
    hasWorkouts: sessions.some((session) => session.endedAt !== undefined),
  }
}

/** The Workout tab when nothing is running: start empty, repeat a recent workout, or start from a template. */
export default function WorkoutStartPanel() {
  const panel = useLiveQuery(loadStartPanel, [])
  const { requestStart, openTemplate, dialog } = useStartWorkout()
  const repeatWorkout = useRepeatWorkout()
  const community = useCommunityStats()
  if (panel === undefined) return null
  const popularIds = popularTemplateIds(community ?? null)

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-3xl">
      <WorkoutHeader />
      <button
        type="button"
        onClick={() => requestStart()}
        className="min-h-14 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
      >
        {t('workout.start.empty')}
      </button>
      {!panel.hasWorkouts && <HowItWorksCard />}
      <RecentWorkouts workouts={panel.recentWorkouts} onRepeat={repeatWorkout} />
      <section aria-label={t('workout.start.templatesTitle')} className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('workout.start.templatesTitle')}</h2>
          <Link to="/templates" className="flex min-h-11 items-center text-sm font-medium text-primary">
            {t('workout.start.allTemplates', { count: panel.templateCount })}
          </Link>
        </div>
        {panel.templates.length === 0 && <p className="text-muted-foreground">{t('workout.start.noTemplates')}</p>}
        <ul className="flex flex-col gap-2 lg:grid lg:grid-cols-2">
          {panel.templates.map((template) => (
            <li key={template.id}>
              <button
                type="button"
                onClick={() => openTemplate(template.id)}
                className="flex min-h-14 w-full items-center justify-between rounded-xl border border-border bg-card px-4 text-left"
              >
                <span className="flex items-center gap-2 font-medium">
                  {templateDisplayName(template)}
                  {popularIds.has(template.id) && <PopularBadge />}
                </span>
                <span className="shrink-0 text-sm text-muted-foreground">
                  {t('templates.exerciseCount', { count: template.exercises.length })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {dialog}
    </main>
  )
}
