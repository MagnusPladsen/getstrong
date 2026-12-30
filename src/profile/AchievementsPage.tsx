import { useState } from 'react'
import { Link } from 'react-router'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { TIER_INFO, TIERS } from '@/xp/achievements'
import { useXpProfile } from '@/xp/load-xp'
import type { AchievementState } from '@/xp/xp-engine'
import { achievementLeft, closestAchievements, goalFromAchievement } from './xp-format'
import { AchievementBadge, DetailPage, UpNextRail } from './xp-parts'

const FILTERS = ['all', 'earned', 'close', 'locked'] as const
type Filter = (typeof FILTERS)[number]

const CLOSE_FRACTION = 0.5

function matchesFilter(state: AchievementState, filter: Filter): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'earned':
      return state.isEarned
    case 'close':
      return !state.isEarned && state.fraction >= CLOSE_FRACTION
    case 'locked':
      return !state.isEarned
  }
}

function statusText(state: AchievementState): string {
  return state.isEarned ? t('profile.achievements.earned') : achievementLeft(state)
}

export default function AchievementsPage() {
  const profile = useXpProfile()
  const [filter, setFilter] = useState<Filter>('all')
  if (!profile) return <DetailPage title={t('profile.achievements.title')}>{null}</DetailPage>
  const earned = profile.achievements.filter((state) => state.isEarned)
  const earnedXp = earned.reduce((sum, state) => sum + TIER_INFO[state.achievement.tier].xp, 0)
  const closest = closestAchievements(profile, 6).map(goalFromAchievement)
  const shown = profile.achievements.filter((state) => matchesFilter(state, filter))
  return (
    <DetailPage title={t('profile.achievements.title')}>
      <p className="text-muted-foreground">
        {t('profile.achievements.summary', { earned: earned.length, total: profile.achievements.length, xp: earnedXp })}
      </p>
      {closest.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">{t('profile.achievements.closest')}</h2>
          <UpNextRail goals={closest} label={t('profile.achievements.closest')} />
        </section>
      )}
      <div role="group" aria-label={t('profile.achievements.filterLabel')} className="flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => setFilter(option)}
            className={cn('min-h-11 rounded-full px-4 text-sm font-semibold', filter === option ? 'bg-foreground text-background' : 'bg-card')}
          >
            {t(`profile.achievements.filters.${option}`)}
          </button>
        ))}
      </div>
      <ul aria-label={t('profile.achievements.tiersLabel')} className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        {TIERS.map((tier) => (
          <li key={tier} className="flex items-center gap-1">
            <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: TIER_INFO[tier].fill }} />
            {TIER_INFO[tier].label}
          </li>
        ))}
      </ul>
      {shown.length === 0 ? (
        <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground">{t('profile.achievements.empty')}</p>
      ) : (
        <ul className="grid grid-cols-3 gap-x-2 gap-y-6 text-center">
          {shown.map((state) => (
            <li key={state.achievement.id}>
              <Link to={`/profile/achievements/${state.achievement.id}`} className="flex flex-col items-center gap-1 rounded-xl p-1 hover:bg-card">
                <AchievementBadge state={state} />
                <span className="line-clamp-2 text-xs font-medium leading-tight">{state.achievement.name}</span>
                <span className="text-[11px] text-muted-foreground">{statusText(state)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DetailPage>
  )
}
