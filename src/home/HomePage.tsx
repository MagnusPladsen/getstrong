import { useLiveQuery } from 'dexie-react-hooks'
import { formatWeekStreak } from '@/lib/format-totals'
import { Flame } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Template } from '@/db/types'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { getActiveSession } from '@/session/session-repo'
import { useStartWorkout } from '@/session/use-start-workout'
import { listTemplates } from '@/templates/template-repo'
import { getSetting } from '@/settings/settings-repo'
import { templateDisplayName } from '@/templates/template-display-name'
import { t } from '@/i18n/translate'
import { useXpProfile } from '@/xp/load-xp'
import { FriendActivityCard } from '@/social/FriendActivityCard'
import { HowItWorksCard } from './HowItWorksCard'
import { LastWeekCard } from './LastWeekCard'
import { LastWorkoutCard } from './LastWorkoutCard'
import { NotificationBell } from '@/social/NotificationBell'
import { StartTips } from './StartTips'
import { WhatsNewBanner } from './WhatsNewBanner'
import { greetingFor, pickQuickTemplates } from './home-data'
import { listRecentWorkouts } from './recent-workouts'
import { useRepeatWorkout } from './use-repeat-workout'

const QUICK_TEMPLATE_COUNT = 3

/** Opening the app mid-workout lands on the workout, once per app launch. */
let hasCheckedLaunch = false
/** Marks the workout page as opened by this redirect, which replaced Home in the history. */
const RESUMED_ON_LAUNCH = { isResumedOnLaunch: true }

async function loadHome() {
  const [active, templates, sessions, recentWorkouts, unit] = await Promise.all([
    getActiveSession(db),
    listTemplates(db),
    db.sessions.toArray(),
    listRecentWorkouts(db, 1),
    getSetting<WeightUnit>(db, 'unit', 'kg'),
  ])
  return {
    activeName: active?.name,
    hasWorkouts: sessions.some((session) => session.endedAt !== undefined),
    quickTemplates: pickQuickTemplates(templates, sessions, QUICK_TEMPLATE_COUNT),
    lastWorkout: recentWorkouts.at(0),
    unit,
  }
}

function WeekCard() {
  const profile = useXpProfile()
  if (!profile) return null
  const percent = Math.min(100, Math.round((profile.thisWeekWorkouts / Math.max(1, profile.weeklyGoal)) * 100))
  return (
    <Link to="/profile/streak" className="flex flex-col gap-3 rounded-2xl bg-card p-4 hover:bg-secondary">
      <span className="flex items-center justify-between gap-3">
        <span className="flex shrink-0 flex-col">
          <span className="font-medium">{t('home.week.title')}</span>
          <span className="text-sm text-muted-foreground">
            {t('home.week.progress', { done: profile.thisWeekWorkouts, count: profile.weeklyGoal })}
          </span>
        </span>
        <span className="flex min-w-0 items-center gap-1 text-right text-sm font-semibold">
          <Flame aria-hidden="true" className={cn('size-5 shrink-0', profile.currentWeekStreak > 0 ? 'fill-primary text-primary' : 'text-muted-foreground')} />
          {formatWeekStreak(profile.currentWeekStreak)}
        </span>
      </span>
      <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-secondary">
        <span className="block h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </span>
    </Link>
  )
}

interface StartCardProps {
  activeName: string | undefined
  quickTemplates: Template[]
  onStartEmpty: () => void
  onOpenTemplate: (templateId: string) => void
}

function StartCard({ activeName, quickTemplates, onStartEmpty, onOpenTemplate }: StartCardProps) {
  if (activeName !== undefined) return null
  return (
    <section aria-label={t('home.start.label')} className="flex flex-col gap-2">
      <button type="button" onClick={onStartEmpty} className="min-h-14 rounded-xl bg-primary px-4 font-semibold text-primary-foreground">
        {t('home.start.button')}
      </button>
      {quickTemplates.length > 0 && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{t('home.start.fromTemplate')}</p>
          <Link to="/templates" className="flex min-h-11 shrink-0 items-center text-sm font-medium text-primary">
            {t('home.start.allTemplates')}
          </Link>
        </div>
      )}
      {quickTemplates.length > 0 && (
        <ul className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 scrollbar-none">
          {quickTemplates.map((template) => (
            <li key={template.id} className="min-w-[9.5rem] flex-1 snap-start">
              <button
                type="button"
                onClick={() => onOpenTemplate(template.id)}
                className="flex h-full min-h-16 w-full flex-col justify-center gap-0.5 rounded-xl border border-border bg-card px-4 py-2 text-left active:bg-secondary"
              >
                <span className="line-clamp-2 text-sm font-medium leading-snug">{templateDisplayName(template)}</span>
                <span className="text-xs text-muted-foreground">{t('templates.exerciseCount', { count: template.exercises.length })}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Today at a glance: start a workout, the last one, the week, friends and tips. */
export default function HomePage() {
  const navigate = useNavigate()
  const { key: locationKey } = useLocation()
  const home = useLiveQuery(loadHome, [])
  const [greeting] = useState(() => greetingFor(new Date()))
  const { requestStart, openTemplate, dialog } = useStartWorkout(() => void navigate('/workout'))
  const repeatWorkout = useRepeatWorkout()

  useEffect(() => {
    if (home === undefined || hasCheckedLaunch) return
    hasCheckedLaunch = true
    const isAppLaunch = locationKey === 'default'
    if (isAppLaunch && home.activeName !== undefined) void navigate('/workout', { replace: true, state: RESUMED_ON_LAUNCH })
  }, [home, navigate, locationKey])

  if (home === undefined) return null
  const { lastWorkout } = home

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-3xl">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{greeting}</h1>
        <NotificationBell />
      </header>
      <StartCard
        activeName={home.activeName}
        quickTemplates={home.quickTemplates}
        onStartEmpty={() => requestStart()}
        onOpenTemplate={openTemplate}
      />
      {!home.hasWorkouts && <HowItWorksCard />}
      {lastWorkout && (
        <LastWorkoutCard
          workout={lastWorkout}
          unit={home.unit}
          canRepeat={home.activeName === undefined}
          onRepeat={() => repeatWorkout(lastWorkout.session.id)}
        />
      )}
      <WeekCard />
      {home.hasWorkouts && <WhatsNewBanner />}
      <LastWeekCard />
      <FriendActivityCard />
      <StartTips />
      {dialog}
    </main>
  )
}
