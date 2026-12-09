import type { GetStrongDb } from '@/db/db'
import type { Exercise, Session } from '@/db/types'
import { workoutVolume } from '@/profile/lifted-stats'
import { countMuscleSets, startOfWeek, type MuscleSetCount } from '@/progress/weekly-muscle-sets'
import { loadXpInput } from '@/xp/load-xp'
import { computeXpProfile, isCompletedSet, type AchievementState, type WorkoutInput, type WorkoutXp } from '@/xp/xp-engine'

const AVERAGE_WINDOW = 10
const WEEK_MS = 7 * 86_400_000

export interface WorkoutTotals {
  durationMs: number
  volumeKg: number
  sets: number
}

export interface FinishData {
  session: Session
  workoutXp: WorkoutXp
  totals: WorkoutTotals
  /** The last workout with the same template (or name), if any. */
  previous?: WorkoutTotals & { startedAt: number }
  /** Averages over your recent workouts before this one. */
  average?: WorkoutTotals
  muscles: MuscleSetCount[]
  achievements: AchievementState[]
  weekWorkouts: number
  weeklyGoal: number
}

function totalsOf(workout: WorkoutInput): WorkoutTotals {
  const { session } = workout
  return {
    durationMs: Math.max(0, (session.endedAt ?? session.startedAt) - session.startedAt),
    volumeKg: workoutVolume(workout),
    sets: workout.entries.flatMap((entry) => entry.sets).filter((set) => isCompletedSet(set) && set.kind !== 'warmup').length,
  }
}

function averageOf(workouts: WorkoutInput[]): WorkoutTotals | undefined {
  if (workouts.length === 0) return undefined
  const totals = workouts.map(totalsOf)
  const mean = (pick: (entry: WorkoutTotals) => number) => totals.reduce((sum, entry) => sum + pick(entry), 0) / totals.length
  return { durationMs: mean((entry) => entry.durationMs), volumeKg: mean((entry) => entry.volumeKg), sets: mean((entry) => entry.sets) }
}

function muscleCounts(workout: WorkoutInput): MuscleSetCount[] {
  const exercises = new Map<string, Exercise>(workout.entries.map((entry) => [entry.exercise.id, entry.exercise]))
  const sets = workout.entries.flatMap((entry) => entry.sets.filter(isCompletedSet).map((set) => ({ ...set, exerciseId: entry.exercise.id })))
  return countMuscleSets(sets, exercises)
}

/** Everything the finish screen and its story show, for one finished workout. */
export async function loadFinishData(db: GetStrongDb, sessionId: string): Promise<FinishData | undefined> {
  const input = await loadXpInput(db)
  const profile = computeXpProfile(input)
  const workout = input.workouts.find((candidate) => candidate.session.id === sessionId)
  const workoutXp = profile.workouts.find((candidate) => candidate.sessionId === sessionId)
  if (!workout || !workoutXp) return undefined
  const { session } = workout
  const counted = new Set(profile.workouts.filter((entry) => entry.isCounted).map((entry) => entry.sessionId))
  const earlier = input.workouts
    .filter((candidate) => candidate.session.startedAt < session.startedAt && counted.has(candidate.session.id))
    .sort((first, second) => second.session.startedAt - first.session.startedAt)
  const comparisonKey = session.templateId ?? session.name
  const previous = earlier.find((candidate) => (candidate.session.templateId ?? candidate.session.name) === comparisonKey)
  const weekStart = startOfWeek(session.startedAt)
  return {
    session,
    workoutXp,
    totals: totalsOf(workout),
    previous: previous && { ...totalsOf(previous), startedAt: previous.session.startedAt },
    average: averageOf(earlier.slice(0, AVERAGE_WINDOW)),
    muscles: muscleCounts(workout),
    achievements: profile.achievements.filter((state) => workoutXp.achievementIds.includes(state.achievement.id)),
    weekWorkouts: profile.countedStarts.filter((time) => time >= weekStart && time < weekStart + WEEK_MS && time <= session.startedAt).length,
    weeklyGoal: profile.weeklyGoal,
  }
}
