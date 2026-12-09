import type { LucideIcon } from 'lucide-react'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { achievementIcon } from './achievement-icons'
import { TIER_INFO } from '@/xp/achievements'
import type { AchievementState, XpProfile } from '@/xp/xp-engine'

export function achievementLeft(state: AchievementState): string {
  const { achievement, value } = state
  return `${achievement.formatProgress(Math.max(0, achievement.target - value))} to go`
}

export interface UpNextGoal {
  key: string
  Icon: LucideIcon
  fill: string
  ink: string
  title: string
  left: string
  reward: string
  fraction: number
  to: string
}

export function goalFromAchievement(state: AchievementState): UpNextGoal {
  const tier = TIER_INFO[state.achievement.tier]
  return {
    key: state.achievement.id,
    Icon: achievementIcon(state.achievement),
    fill: tier.fill,
    ink: tier.ink,
    title: state.achievement.name,
    left: achievementLeft(state),
    reward: `+${tier.xp.toLocaleString('en-US')}`,
    fraction: state.fraction,
    to: `/profile/achievements/${state.achievement.id}`,
  }
}

/** Unearned achievements closest to done, most progress first. */
export function closestAchievements(profile: XpProfile, limit: number): AchievementState[] {
  return profile.achievements
    .filter((state) => !state.isEarned && state.achievement.kind === 'stat' && state.fraction > 0)
    .sort((first, second) => second.fraction - first.fraction)
    .slice(0, limit)
}

/** Big totals: tonnes when in kg, pounds otherwise. */
export function formatLifted(volumeKg: number, unit: WeightUnit): string {
  if (unit === 'lb') return `${Math.round(kgToDisplay(volumeKg, 'lb')).toLocaleString('en-US')} lb`
  if (volumeKg < 1000) return `${Math.round(volumeKg).toLocaleString('en-US')} kg`
  return `${(volumeKg / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} t`
}

export function formatEarnedDate(timestamp: number): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(timestamp)
}
