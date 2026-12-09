import { countMuscleSets, startOfWeek, type MuscleSetCount } from '@/progress/weekly-muscle-sets'
import { isCompletedSet, type WorkoutInput, type XpProfile } from '@/xp/xp-engine'
import { workoutVolume } from './lifted-stats'

const DAY_MS = 86_400_000
const DAYS_PER_WEEK = 7

export interface WeekRecap {
  weekStart: number
  workouts: number
  weeklyGoal: number
  /** Monday first: whether a counted workout started that day. */
  trainedDays: boolean[]
  durationMs: number
  volumeKg: number
  sets: number
  records: number
  xp: number
  muscles: MuscleSetCount[]
}

/** This week's counted workouts, added up for the Profile week recap. */
export function buildWeekRecap(workouts: WorkoutInput[], profile: XpProfile, now: number): WeekRecap {
  const weekStart = startOfWeek(now)
  const weekXp = profile.workouts.filter((entry) => entry.isCounted && entry.startedAt >= weekStart && entry.startedAt < weekStart + DAYS_PER_WEEK * DAY_MS)
  const ids = new Set(weekXp.map((entry) => entry.sessionId))
  const week = workouts.filter((workout) => ids.has(workout.session.id))
  const sets = week.flatMap((workout) => workout.entries.flatMap((entry) => entry.sets.filter((set) => isCompletedSet(set) && set.kind !== 'warmup').map((set) => ({ ...set, exerciseId: entry.exercise.id }))))
  const exercises = new Map(week.flatMap((workout) => workout.entries.map((entry) => [entry.exercise.id, entry.exercise] as const)))
  const trainedDays = Array.from({ length: DAYS_PER_WEEK }, () => false)
  for (const entry of weekXp) trainedDays[Math.floor((startOfDay(entry.startedAt) - weekStart) / DAY_MS)] = true
  return {
    weekStart,
    workouts: weekXp.length,
    weeklyGoal: profile.weeklyGoal,
    trainedDays,
    durationMs: week.reduce((sum, workout) => sum + Math.max(0, (workout.session.endedAt ?? workout.session.startedAt) - workout.session.startedAt), 0),
    volumeKg: week.reduce((sum, workout) => sum + workoutVolume(workout), 0),
    sets: sets.length,
    records: weekXp.reduce((sum, entry) => sum + entry.records.length, 0),
    xp: weekXp.reduce((sum, entry) => sum + entry.xp, 0),
    muscles: countMuscleSets(sets, exercises),
  }
}

function startOfDay(time: number): number {
  const date = new Date(time)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}
