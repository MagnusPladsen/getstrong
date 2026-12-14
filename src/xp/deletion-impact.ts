import type { GetStrongDb } from '@/db/db'
import { t } from '@/i18n/translate'
import { loadXpInput } from './load-xp'
import { computeXpProfile, type XpInput } from './xp-engine'

export interface DeletionImpact {
  xpLost: number
  levelBefore: number
  levelAfter: number
  lostAchievements: string[]
}

/** What deleting a workout would take away. XP is derived, so this compares the profile with and without it. */
export function sessionDeletionImpact(input: XpInput, sessionId: string): DeletionImpact {
  const before = computeXpProfile(input)
  const after = computeXpProfile({ ...input, workouts: input.workouts.filter((workout) => workout.session.id !== sessionId) })
  const stillEarned = new Set(after.achievements.filter((state) => state.isEarned).map((state) => state.achievement.id))
  return {
    xpLost: Math.max(0, before.totalXp - after.totalXp),
    levelBefore: before.level.level,
    levelAfter: after.level.level,
    lostAchievements: before.achievements
      .filter((state) => state.isEarned && !stillEarned.has(state.achievement.id))
      .map((state) => state.achievement.name),
  }
}

export async function loadSessionDeletionImpact(db: GetStrongDb, sessionId: string): Promise<DeletionImpact> {
  return sessionDeletionImpact(await loadXpInput(db), sessionId)
}

export function describeDeletionImpact(impact: DeletionImpact): string | undefined {
  const parts: string[] = []
  if (impact.xpLost > 0) parts.push(t('xp.deletion.xpLost', { xp: impact.xpLost }))
  if (impact.levelAfter < impact.levelBefore) parts.push(t('xp.deletion.levelDrop', { before: impact.levelBefore, after: impact.levelAfter }))
  if (impact.lostAchievements.length > 0) parts.push(t('xp.deletion.achievementsLost', { names: impact.lostAchievements.join(', ') }))
  return parts.length > 0 ? parts.join(' ') : undefined
}
