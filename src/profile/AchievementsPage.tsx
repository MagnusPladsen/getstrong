import { useState } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import { TIER_INFO, TIERS } from '@/xp/achievements'
import { useXpProfile } from '@/xp/load-xp'
import type { AchievementState } from '@/xp/xp-engine'
import { achievementLeft, closestAchievements, goalFromAchievement } from './xp-format'
import { AchievementBadge, DetailPage, UpNextRail } from './xp-parts'

const FILTERS = ['All', 'Earned', 'Close to it', 'Locked'] as const
type Filter = (typeof FILTERS)[number]

const CLOSE_FRACTION = 0.5

function matchesFilter(state: AchievementState, filter: Filter): boolean {
  switch (filter) {
    case 'All':
      return true
    case 'Earned':
      return state.isEarned
    case 'Close to it':
      return !state.isEarned && state.fraction >= CLOSE_FRACTION
    case 'Locked':
      return !state.isEarned
  }
}

function statusText(state: AchievementState): string {
  return state.isEarned ? 'Earned' : achievementLeft(state)
}

export default function AchievementsPage() {
  const profile = useXpProfile()
  const [filter, setFilter] = useState<Filter>('All')
  if (!profile) return null
  const earned = profile.achievements.filter((state) => state.isEarned)
  const earnedXp = earned.reduce((sum, state) => sum + TIER_INFO[state.achievement.tier].xp, 0)
  const shown = profile.achievements.filter((state) => matchesFilter(state, filter))
  return (
    <DetailPage title="Achievements">
      <p className="text-muted-foreground">
        {earned.length} of {profile.achievements.length} earned · {earnedXp.toLocaleString('en-US')} XP from achievements
      </p>
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Closest to unlock</h2>
        <UpNextRail goals={closestAchievements(profile, 6).map(goalFromAchievement)} label="Closest to unlock" />
      </section>
      <div role="group" aria-label="Filter achievements" className="flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => setFilter(option)}
            className={cn('min-h-9 rounded-full px-3 text-sm font-semibold', filter === option ? 'bg-foreground text-background' : 'bg-card')}
          >
            {option}
          </button>
        ))}
      </div>
      <ul aria-label="Tiers" className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        {TIERS.map((tier) => (
          <li key={tier} className="flex items-center gap-1">
            <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: TIER_INFO[tier].fill }} />
            {TIER_INFO[tier].label}
          </li>
        ))}
      </ul>
      {shown.length === 0 ? (
        <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground">Nothing here yet. Keep training and check back.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-x-2 gap-y-4 text-center">
          {shown.map((state) => (
            <li key={state.achievement.id}>
              <Link to={`/profile/achievements/${state.achievement.id}`} className="flex flex-col items-center gap-1 rounded-xl p-1 hover:bg-card">
                <AchievementBadge state={state} />
                <span className="line-clamp-2 min-h-[2lh] text-xs font-medium leading-tight">{state.achievement.name}</span>
                <span className="text-[11px] text-muted-foreground">{statusText(state)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DetailPage>
  )
}
