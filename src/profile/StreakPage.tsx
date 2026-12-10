import { Flame } from 'lucide-react'
import { ArticleTeaser } from '@/help/ArticleTeaser'
import { useState } from 'react'
import { Link } from 'react-router'
import { ConsistencyGrid } from '@/progress/ConsistencyGrid'
import { localDayKey } from '@/progress/stats'
import { useXpProfile } from '@/xp/load-xp'
import { XP } from '@/xp/xp-engine'
import { DetailPage } from './xp-parts'

export default function StreakPage() {
  const profile = useXpProfile()
  const [now] = useState(() => Date.now())
  if (!profile) return null
  const weeks = profile.currentWeekStreak
  const left = Math.max(0, profile.weeklyGoal - profile.thisWeekWorkouts)
  const nextBonus = Math.min(XP.weeklyGoalBase + XP.weeklyGoalPerWeek * weeks, XP.weeklyGoalMax)
  const stats = [
    { label: 'Day streak', value: `${profile.currentDayStreak} ${profile.currentDayStreak === 1 ? 'day' : 'days'}` },
    { label: 'Longest weeks', value: `${profile.stats.bestWeekStreak}` },
    { label: 'Longest days', value: `${profile.stats.bestDayStreak}` },
  ]
  return (
    <DetailPage title="Streak">
      <section className="flex flex-col items-center gap-1 rounded-2xl bg-card p-6 text-center">
        <Flame aria-hidden="true" className="size-12 fill-primary text-primary motion-safe:animate-pulse" />
        <p className="font-display text-6xl font-bold leading-none">{weeks}</p>
        <p className="font-semibold">week streak</p>
        <p className="text-sm text-muted-foreground">
          {left === 0
            ? `Weekly goal hit: ${profile.thisWeekWorkouts} of ${profile.weeklyGoal} this week`
            : `${left} more ${left === 1 ? 'workout' : 'workouts'} this week: +${nextBonus} XP`}
        </p>
      </section>
      <ConsistencyGrid trainedDays={new Set(profile.countedStarts.map(localDayKey))} now={now} isStreakShown={false} />
      <section aria-label="Streak records" className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl bg-card p-3">
            <p className="text-xs text-muted-foreground">{stat.label}</p>
            <p className="font-display text-xl font-bold">{stat.value}</p>
          </div>
        ))}
      </section>
      <p className="text-sm text-muted-foreground">
        Your week streak grows each week you hit your goal of {profile.weeklyGoal} {profile.weeklyGoal === 1 ? 'workout' : 'workouts'}.{' '}
        <Link to="/settings" className="text-primary underline">Change goal</Link>. Up to 2 rest days in a row keep your day streak alive.
      </p>
      <ArticleTeaser slug="building-a-training-habit" />
    </DetailPage>
  )
}
