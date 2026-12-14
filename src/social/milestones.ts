import { ACHIEVEMENTS } from '@/xp/achievements'
import { levelProgress } from '@/xp/levels'
import type { XpProfile } from '@/xp/xp-engine'
import { t } from '@/i18n/translate'

export const MILESTONE_COUNT = 6

/** A dated highlight a friend can see: never weights, names of custom exercises or body data. */
export type SharedMilestone =
  | { kind: 'level'; level: number; at: number }
  | { kind: 'achievement'; achievementId: string; at: number }
  | { kind: 'records'; count: number; at: number }

function workoutMilestones(profile: XpProfile): SharedMilestone[] {
  return profile.workouts.flatMap((workout): SharedMilestone[] => {
    const levelBefore = levelProgress(workout.xpBefore).level
    const levelAfter = levelProgress(workout.xpBefore + workout.xp).level
    const milestones: SharedMilestone[] = []
    if (levelAfter > levelBefore) milestones.push({ kind: 'level', level: levelAfter, at: workout.startedAt })
    if (workout.records.length > 0) milestones.push({ kind: 'records', count: workout.records.length, at: workout.startedAt })
    return milestones
  })
}

function achievementMilestones(profile: XpProfile): SharedMilestone[] {
  return profile.achievements.flatMap((state): SharedMilestone[] =>
    state.isEarned && state.earnedAt !== undefined ? [{ kind: 'achievement', achievementId: state.achievement.id, at: state.earnedAt }] : [],
  )
}

/** The latest level-ups, achievements and record-setting workouts, newest first. */
export function buildMilestones(profile: XpProfile): SharedMilestone[] {
  return [...workoutMilestones(profile), ...achievementMilestones(profile)]
    .sort((first, second) => second.at - first.at)
    .slice(0, MILESTONE_COUNT)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPositiveWhole(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

function toMilestone(value: unknown): SharedMilestone[] {
  if (!isRecord(value) || typeof value.at !== 'number' || !Number.isFinite(value.at)) return []
  if (value.kind === 'level' && isPositiveWhole(value.level)) return [{ kind: 'level', level: value.level, at: value.at }]
  if (value.kind === 'records' && isPositiveWhole(value.count)) return [{ kind: 'records', count: value.count, at: value.at }]
  if (value.kind === 'achievement' && ACHIEVEMENTS.some((achievement) => achievement.id === value.achievementId)) {
    return [{ kind: 'achievement', achievementId: value.achievementId as string, at: value.at }]
  }
  return []
}

/** Reads milestones someone else published, dropping anything malformed or unknown. */
export function parseMilestones(value: unknown): SharedMilestone[] {
  return Array.isArray(value) ? value.slice(0, MILESTONE_COUNT).flatMap(toMilestone) : []
}

export function describeMilestone(milestone: SharedMilestone): string {
  if (milestone.kind === 'level') return t('social.milestones.level', { level: milestone.level })
  if (milestone.kind === 'records') return t('social.milestones.records', { count: milestone.count })
  const achievement = ACHIEVEMENTS.find((item) => item.id === milestone.achievementId)
  return t('social.milestones.achievement', { name: achievement?.name ?? t('social.milestones.anAchievement') })
}
