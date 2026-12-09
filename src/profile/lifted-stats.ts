import type { WorkoutInput } from '@/xp/xp-engine'
import { isCompletedSet } from '@/xp/xp-engine'

export interface MonthVolume {
  start: number
  volumeKg: number
}

export interface ExerciseVolume {
  exerciseId: string
  name: string
  volumeKg: number
}

export function entryVolume(entry: WorkoutInput['entries'][number]): number {
  if (entry.exercise.setType !== 'weight_reps') return 0
  return entry.sets
    .filter((set) => isCompletedSet(set) && set.kind !== 'warmup')
    .reduce((total, set) => total + (set.weightKg ?? 0) * (set.reps ?? 0), 0)
}

export function workoutVolume(workout: WorkoutInput): number {
  return workout.entries.reduce((sum, entry) => sum + entryVolume(entry), 0)
}

/** Volume per calendar month for the last `months` months, oldest first. */
export function buildMonthlyVolume(workouts: WorkoutInput[], months: number, now: number): MonthVolume[] {
  const current = new Date(now)
  const buckets = Array.from({ length: months }, (_, index) => ({
    start: new Date(current.getFullYear(), current.getMonth() - (months - 1 - index), 1).getTime(),
    volumeKg: 0,
  }))
  for (const workout of workouts) {
    const bucket = buckets.findLast((candidate) => candidate.start <= workout.session.startedAt)
    if (!bucket || workout.session.startedAt > now) continue
    bucket.volumeKg += workoutVolume(workout)
  }
  return buckets
}

export function topExercisesByVolume(workouts: WorkoutInput[], limit: number): ExerciseVolume[] {
  const totals = new Map<string, ExerciseVolume>()
  for (const entry of workouts.flatMap((workout) => workout.entries)) {
    const volumeKg = entryVolume(entry)
    if (volumeKg === 0) continue
    const existing = totals.get(entry.exercise.id)
    if (existing) existing.volumeKg += volumeKg
    else totals.set(entry.exercise.id, { exerciseId: entry.exercise.id, name: entry.exercise.name, volumeKg })
  }
  return [...totals.values()].sort((first, second) => second.volumeKg - first.volumeKg).slice(0, limit)
}
