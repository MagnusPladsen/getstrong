import type { GetStrongDb } from '@/db/db'
import { listFinishedSessions } from '@/session/session-repo'
import { loadXpProfile } from '@/xp/load-xp'
import { buildMilestones, parseMilestones, type SharedMilestone } from './milestones'
import { messagesIn, t } from '@/i18n/translate'

export const RECENT_WORKOUT_COUNT = 5
export const LATEST_ACHIEVEMENT_COUNT = 6
const MAX_EXERCISE_NAMES = 8
const MAX_TEXT = 60

export interface SharedWorkout {
  name: string
  startedAt: number
  minutes: number
  exerciseCount: number
  /** Built-in exercises only; custom exercise names never leave the device. */
  exercises: string[]
}

/** The only data a public profile shares. No weights, journal, food or body data. */
export interface ProfileSnapshot {
  level: number
  rank: string
  weekStreak: number
  workouts: number
  minutes: number
  records: number
  achievementsEarned: number
  latestAchievementIds: string[]
  recentWorkouts: SharedWorkout[]
  /** Missing from snapshots published before milestones existed. */
  milestones: SharedMilestone[]
}

async function loadSharedWorkouts(db: GetStrongDb): Promise<SharedWorkout[]> {
  const recent = (await listFinishedSessions(db)).slice(0, RECENT_WORKOUT_COUNT)
  const exercises = new Map((await db.exercises.toArray()).map((exercise) => [exercise.id, exercise]))
  return Promise.all(
    recent.map(async (summary) => {
      const sessionExercises = await db.sessionExercises.where('sessionId').equals(summary.session.id).sortBy('order')
      const names = sessionExercises
        .map((sessionExercise) => exercises.get(sessionExercise.exerciseId))
        .filter((exercise) => exercise !== undefined && !exercise.isCustom)
        .map((exercise) => exercise!.name)
      return {
        name: summary.session.name.slice(0, MAX_TEXT),
        startedAt: summary.session.startedAt,
        minutes: Math.round(summary.durationMs / 60_000),
        exerciseCount: summary.exerciseCount,
        exercises: names.slice(0, MAX_EXERCISE_NAMES),
      }
    }),
  )
}

export async function buildProfileSnapshot(db: GetStrongDb, now: number = Date.now()): Promise<ProfileSnapshot> {
  const profile = await loadXpProfile(db, now)
  const earned = profile.achievements
    .filter((state) => state.isEarned)
    .sort((first, second) => (second.earnedAt ?? 0) - (first.earnedAt ?? 0))
  return {
    level: profile.level.level,
    // The share preview is English, so the rank is stored in English; the app shows it from the level.
    rank: messagesIn('en').xp.ranks[profile.level.rank.key],
    weekStreak: profile.currentWeekStreak,
    workouts: profile.stats.workouts,
    minutes: Math.round(profile.stats.minutes),
    records: profile.stats.records,
    achievementsEarned: earned.length,
    latestAchievementIds: earned.slice(0, LATEST_ACHIEVEMENT_COUNT).map((state) => state.achievement.id),
    recentWorkouts: await loadSharedWorkouts(db),
    milestones: buildMilestones(profile),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
}

function toText(value: unknown): string {
  return typeof value === 'string' ? value.slice(0, MAX_TEXT) : ''
}

function toTexts(value: unknown, limit: number): string[] {
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string').slice(0, limit).map(toText) : []
}

function toWorkout(value: unknown): SharedWorkout[] {
  if (!isRecord(value) || typeof value.startedAt !== 'number') return []
  return [
    {
      name: toText(value.name) || t('social.sharedWorkout.fallbackName'),
      startedAt: value.startedAt,
      minutes: toCount(value.minutes),
      exerciseCount: toCount(value.exerciseCount),
      exercises: toTexts(value.exercises, MAX_EXERCISE_NAMES),
    },
  ]
}

/** Reads a snapshot someone else published, dropping anything malformed. */
export function parseProfileSnapshot(value: unknown): ProfileSnapshot | undefined {
  if (!isRecord(value) || typeof value.level !== 'number') return undefined
  return {
    level: toCount(value.level),
    rank: toText(value.rank),
    weekStreak: toCount(value.weekStreak),
    workouts: toCount(value.workouts),
    minutes: toCount(value.minutes),
    records: toCount(value.records),
    achievementsEarned: toCount(value.achievementsEarned),
    latestAchievementIds: toTexts(value.latestAchievementIds, LATEST_ACHIEVEMENT_COUNT),
    recentWorkouts: Array.isArray(value.recentWorkouts) ? value.recentWorkouts.slice(0, RECENT_WORKOUT_COUNT).flatMap(toWorkout) : [],
    milestones: parseMilestones(value.milestones),
  }
}
