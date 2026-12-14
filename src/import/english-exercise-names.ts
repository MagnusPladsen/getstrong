import type { Exercise } from '@/db/types'

/** Exercise id → English name of every built-in exercise, since Strong and Hevy files name exercises in English. */
export type EnglishExerciseNames = ReadonlyMap<string, string>

export async function loadEnglishExerciseNames(): Promise<EnglishExerciseNames> {
  const seed = (await import('@/exercises/exercise-seed.json')).default as Exercise[]
  return new Map(seed.map((exercise) => [exercise.id, exercise.name]))
}
