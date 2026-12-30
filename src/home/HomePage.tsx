import { useLiveQuery } from 'dexie-react-hooks'
import { formatWeekStreak } from '@/lib/format-totals'
import { Flame, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { getActiveSession } from '@/session/session-repo'
import ElapsedTimer from '@/session/ElapsedTimer'
import { useStartWorkout } from '@/session/use-start-workout'
import { useWorkoutStatus, type WorkoutStatus } from '@/session/use-workout-status'
import { StartWorkoutSheet } from '@/workout/StartWorkoutSheet'
import { getSetting } from '@/settings/settings-repo'
import { t } from '@/i18n/translate'
import { useXpProfile } from '@/xp/load-xp'
import { FriendActivityCard } from '@/social/FriendActivityCard'
import { HowItWorksCard } from './HowItWorksCard'
import { LastWeekCard } from './LastWeekCard'
import { LastWorkoutCard } from './LastWorkoutCard'
import { NotificationBell } from '@/social/NotificationBell'
import { StartTips } from './StartTips'
import { WhatsNewBanner } from './WhatsNewBanner'
import { greetingFor } from './home-data'
import { listRecentWorkouts } from './recent-workouts'
import { useRepeatWorkout } from './use-repeat-workout'

const MAIN_CLASS = 'mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-3xl'

/** Opening the app mid-workout lands on the workout, once per app launch. */
let hasCheckedLaunch = false
/** Marks the workout page as opened by this redirect, which replaced Home in the history. */
const RESUMED_ON_LAUNCH = { isResumedOnLaunch: true }

async function loadHome() {
  const [active, sessions, recentWorkouts, unit] = await Promise.all([
    getActiveSession(db),
    db.sessions.toArray(),
    listRecentWorkouts(db, 1),
    getSetting<WeightUnit>(db, 'unit', 'kg'),
  ])
  return {
    activeName: active?.name,
    hasWorkouts: sessions.some((session) => session.endedAt !== undefined),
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

/** Home's main button. It opens the chooser: empty, from a template, or repeat a past workout. */
function StartButton({ onStart }: { onStart: () => void }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={t('home.start.button')}
      onClick={onStart}
      className="flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl bg-primary px-4 py-2 text-primary-foreground active:opacity-90"
    >
      <span className="text-lg font-bold">{t('home.start.button')}</span>
      <span className="text-sm opacity-80">{t('home.start.hint')}</span>
    </button>
  )
}

/** Takes the Start button's place while a workout is open, so the top of Home always leads to the workout. */
function ResumeCard({ status }: { status: WorkoutStatus }) {
  return (
    <Link
      to="/workout"
      aria-label={t('home.start.resumeNamed', { name: status.name })}
      className="flex min-h-16 items-center gap-3 rounded-xl border border-primary/50 bg-card py-2 pl-4 pr-3 active:bg-secondary"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-medium text-primary">{t('home.start.resumeTitle')}</span>
        <span className="truncate text-lg font-semibold">{status.name}</span>
      </span>
      <ElapsedTimer startedAt={status.startedAt} className="font-display text-lg font-bold tabular-nums" />
      <span className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 font-bold text-primary-foreground">
        <Play aria-hidden="true" className="size-4 fill-current" />
        {t('home.start.resume')}
      </span>
    </Link>
  )
}

/** Today at a glance: start a workout, the last one, the week, friends and tips. */
export default function HomePage() {
  const navigate = useNavigate()
  const { key: locationKey } = useLocation()
  const home = useLiveQuery(loadHome, [])
  const [greeting] = useState(() => greetingFor(new Date()))
  const { requestStart, dialog } = useStartWorkout(() => void navigate('/workout'))
  const repeatWorkout = useRepeatWorkout()
  const workoutStatus = useWorkoutStatus()
  const [isChoosingStart, setIsChoosingStart] = useState(false)

  /** Closes the chooser first, so the warm-up question or the workout never opens underneath it. */
  function chooseStart(start: () => void) {
    setIsChoosingStart(false)
    start()
  }

  useEffect(() => {
    if (home === undefined || hasCheckedLaunch) return
    hasCheckedLaunch = true
    const isAppLaunch = locationKey === 'default'
    if (isAppLaunch && home.activeName !== undefined) void navigate('/workout', { replace: true, state: RESUMED_ON_LAUNCH })
  }, [home, navigate, locationKey])

  const header = (
    <header className="flex items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">{greeting}</h1>
      <NotificationBell />
    </header>
  )
  // The greeting shows at once; the cards wait for the database so they never jump around.
  if (home === undefined || workoutStatus === undefined) return <main className={MAIN_CLASS}>{header}</main>
  const { lastWorkout } = home

  return (
    <main className={MAIN_CLASS}>
      {header}
      {workoutStatus ? <ResumeCard status={workoutStatus} /> : <StartButton onStart={() => setIsChoosingStart(true)} />}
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
      {isChoosingStart && (
        <StartWorkoutSheet
          onStartEmpty={() => chooseStart(() => requestStart())}
          onStartTemplate={(templateId) => chooseStart(() => requestStart(templateId))}
          onRepeat={(sessionId) => chooseStart(() => repeatWorkout(sessionId))}
          onClose={() => setIsChoosingStart(false)}
        />
      )}
      {dialog}
    </main>
  )
}
