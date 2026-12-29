import type { GetStrongDb } from '@/db/db'
import type { Exercise, Muscle, SetEntry } from '@/db/types'

const SECONDARY_SHARE = 0.5
const DAYS_PER_WEEK = 7

export interface MuscleSetCount {
  muscle: Muscle
  sets: number
}

export function startOfWeek(now: number): number {
  const date = new Date(now)
  const daysSinceMonday = (date.getDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - daysSinceMonday)
  return date.getTime()
}

export function countMuscleSets(sets: SetEntry[], exercises: Map<string, Exercise>): MuscleSetCount[] {
  const totals = new Map<Muscle, number>()
  const add = (muscle: Muscle, amount: number) => totals.set(muscle, (totals.get(muscle) ?? 0) + amount)
  for (const set of sets) {
    if (!set.done || set.kind === 'warmup') continue
    const exercise = exercises.get(set.exerciseId)
    if (!exercise) continue
    exercise.primaryMuscles.forEach((muscle) => add(muscle, 1))
    exercise.secondaryMuscles.forEach((muscle) => add(muscle, SECONDARY_SHARE))
  }
  return [...totals].map(([muscle, count]) => ({ muscle, sets: count })).sort((a, b) => b.sets - a.sets)
}

/** Sets per muscle a template plans, counting its working sets the same way as finished ones. */
export function countPlannedMuscleSets(entries: { exerciseId: string; sets: number }[], exercises: Map<string, Exercise>): MuscleSetCount[] {
  const sets = entries.flatMap((entry, index) =>
    Array.from({ length: entry.sets }, (_, order): SetEntry => ({ id: `${index}-${order}`, sessionId: '', sessionExerciseId: '', exerciseId: entry.exerciseId, order, done: true })),
  )
  return countMuscleSets(sets, exercises)
}

export async function loadWeeklyMuscleSets(db: GetStrongDb, now: number = Date.now()): Promise<MuscleSetCount[]> {
  const weekStart = startOfWeek(now)
  // One read of the whole table, filtered in memory: a Dexie filter() walks it row by row, far slower on a long history.
  const sets = (await db.sets.toArray()).filter((set) => set.done && (set.completedAt ?? 0) >= weekStart)
  const exercises = await db.exercises.bulkGet([...new Set(sets.map((set) => set.exerciseId))])
  const exerciseById = new Map(exercises.flatMap((exercise) => (exercise ? [[exercise.id, exercise] as const] : [])))
  return countMuscleSets(sets, exerciseById)
}
