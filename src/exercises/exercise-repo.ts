import type { GetStrongDb } from '@/db/db'
import type { Exercise, MuscleGroup } from '@/db/types'

export interface ExerciseFilters {
  group?: MuscleGroup
  equipment?: string
}

export async function searchExercises(
  db: GetStrongDb,
  query: string,
  filters: ExerciseFilters = {},
): Promise<Exercise[]> {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const exercises = await db.exercises.toArray()
  return exercises
    .filter((exercise) => !exercise.archived)
    .filter((exercise) => !filters.group || exercise.group === filters.group)
    .filter((exercise) => !filters.equipment || exercise.equipment === filters.equipment)
    .filter((exercise) => words.every((word) => exercise.name.toLowerCase().includes(word)))
    .sort((first, second) => first.name.localeCompare(second.name))
}

export async function listEquipment(db: GetStrongDb): Promise<string[]> {
  const exercises = await db.exercises.toArray()
  const equipment = exercises.filter((exercise) => !exercise.archived).map((exercise) => exercise.equipment)
  return [...new Set(equipment)].sort((first, second) => first.localeCompare(second))
}

export function getExercise(db: GetStrongDb, id: string): Promise<Exercise | undefined> {
  return db.exercises.get(id)
}
