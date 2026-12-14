import { useLiveQuery } from 'dexie-react-hooks'
import { formatWeekStreak } from '@/lib/format-totals'
import { Flame } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Template } from '@/db/types'
import { PopularExercises } from '@/community/PopularExercises'
import { useCommunityStats } from '@/community/use-community-stats'
import { QuoteCard } from '@/motivation/QuoteCard'
import { ProteinTodayCard } from '@/nutrition/ProteinTodayCard'
import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'
import { getActiveSession } from '@/session/session-repo'
import { useStartWorkout } from '@/session/use-start-workout'
import { listTemplates } from '@/templates/template-repo'
import { useXpProfile } from '@/xp/load-xp'
import { FriendActivityCard } from '@/social/FriendActivityCard'
import { HowItWorksCard } from './HowItWorksCard'
import { LastWeekCard } from './LastWeekCard'
import { NotificationBell } from '@/social/NotificationBell'
import { ReadCard } from './ReadCard'
import { StartTips } from './StartTips'
import { WhatsNewBanner } from './WhatsNewBanner'
import { greetingFor, pickRecentTemplates } from './home-data'

const QUICK_TEMPLATE_COUNT = 2

/** Opening the app mid-workout lands on the workout, once per app launch. */
let hasCheckedLaunch = false
/** Marks the workout page as opened by this redirect, which replaced Home in the history. */
const RESUMED_ON_LAUNCH = { isResumedOnLaunch: true }

async function loadHome() {
  const [active, templates, sessions] = await Promise.all([getActiveSession(db), listTemplates(db), db.sessions.toArray()])
  return {
    activeName: active?.name,
    hasWorkouts: sessions.some((session) => session.endedAt !== undefined),
    quickTemplates: pickRecentTemplates(templates, sessions, QUICK_TEMPLATE_COUNT),
  }
}

function WeekCard() {
  const profile = useXpProfile()
  if (!profile) return null
  const percent = Math.min(100, Math.round((profile.thisWeekWorkouts / Math.max(1, profile.weeklyGoal)) * 100))
  return (
    <Link to="/profile/streak" className="flex flex-col gap-3 rounded-2xl bg-card p-4 hover:bg-secondary">
      <span className="flex items-center justify-between gap-3">
        <span className="flex flex-col">
          <span className="font-medium">This week</span>
          <span className="text-sm text-muted-foreground">
            {profile.thisWeekWorkouts} of {profile.weeklyGoal} workouts
          </span>
        </span>
        <span className="flex items-center gap-1 text-sm font-semibold">
          <Flame aria-hidden="true" className={cn('size-5', profile.currentWeekStreak > 0 ? 'fill-primary text-primary' : 'text-muted-foreground')} />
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
  if (activeName !== undefined) {
    return (
      <Link
        to="/workout"
        className="flex min-h-16 items-center justify-between gap-3 rounded-xl bg-primary px-4 text-primary-foreground"
      >
        <span className="flex flex-col">
          <span className="text-sm opacity-80">Workout in progress</span>
          <span className="font-semibold">{activeName}</span>
        </span>
        <span className="font-semibold">Resume ›</span>
      </Link>
    )
  }
  return (
    <section aria-label="Start a workout" className="flex flex-col gap-2">
      <button type="button" onClick={onStartEmpty} className="min-h-14 rounded-xl bg-primary px-4 font-semibold text-primary-foreground">
        Start workout
      </button>
      {quickTemplates.length > 0 && (
        <div className="flex gap-2">
          {quickTemplates.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => onOpenTemplate(template.id)}
              className="min-h-11 flex-1 truncate rounded-xl border border-border bg-card px-3 text-sm font-medium"
            >
              {template.name}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

/** Today at a glance: start or resume training, food, the week, and tips. */
export default function HomePage() {
  const navigate = useNavigate()
  const { key: locationKey } = useLocation()
  const home = useLiveQuery(loadHome, [])
  const today = useToday()
  const community = useCommunityStats()
  const [greeting] = useState(() => greetingFor(new Date()))
  const { requestStart, openTemplate, dialog } = useStartWorkout(() => void navigate('/workout'))

  useEffect(() => {
    if (home === undefined || hasCheckedLaunch) return
    hasCheckedLaunch = true
    const isAppLaunch = locationKey === 'default'
    if (isAppLaunch && home.activeName !== undefined) void navigate('/workout', { replace: true, state: RESUMED_ON_LAUNCH })
  }, [home, navigate, locationKey])

  if (home === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 lg:max-w-3xl">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{greeting}</h1>
        <NotificationBell />
      </header>
      {home.hasWorkouts && <WhatsNewBanner />}
      <StartCard
        activeName={home.activeName}
        quickTemplates={home.quickTemplates}
        onStartEmpty={() => requestStart()}
        onOpenTemplate={openTemplate}
      />
      {!home.hasWorkouts && <HowItWorksCard />}
      <WeekCard />
      <LastWeekCard />
      <FriendActivityCard />
      <ProteinTodayCard placement="home" />
      <ReadCard seed={today} />
      <StartTips />
      {community && <PopularExercises items={community.exercises} />}
      <QuoteCard seed={today} />
      {dialog}
    </main>
  )
}
