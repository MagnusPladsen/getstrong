import type { LucideIcon } from 'lucide-react'
import { intlLocale, t } from '@/i18n/translate'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { achievementIcon } from './achievement-icons'
import { TIER_INFO } from '@/xp/achievements'
import type { AchievementState, XpProfile } from '@/xp/xp-engine'

export function achievementLeft(state: AchievementState): string {
  const { achievement, value } = state
  return t('profile.toGo', { value: achievement.formatProgress(Math.max(0, achievement.target - value)) })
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
    reward: `+${tier.xp.toLocaleString(intlLocale())}`,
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
  if (unit === 'lb') return `${Math.round(kgToDisplay(volumeKg, 'lb')).toLocaleString(intlLocale())} lb`
  if (volumeKg < 1000) return `${Math.round(volumeKg).toLocaleString(intlLocale())} kg`
  return `${(volumeKg / 1000).toLocaleString(intlLocale(), { maximumFractionDigits: 1 })} t`
}

export function formatEarnedDate(timestamp: number): string {
  return new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(timestamp)
}

/** One-letter weekday names, Monday first, in the active language. */
export function weekdayLetters(): string[] {
  const letter = new Intl.DateTimeFormat(intlLocale(), { weekday: 'narrow' })
  return Array.from({ length: 7 }, (_, index) => letter.format(new Date(2024, 0, 1 + index)))
}
