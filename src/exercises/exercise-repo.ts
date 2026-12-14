import { newId, type GetStrongDb } from '@/db/db'
import type { Exercise, Muscle, MuscleGroup, SetType } from '@/db/types'
import { t } from '@/i18n/translate'

export interface ExerciseFilters {
  group?: MuscleGroup
  muscle?: Muscle
  equipment?: string
}

/** Lowercase letters and digits only, so "pull-up", "pull up" and "Pullups" match each other. */
function toSearchKey(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
}

export async function searchExercises(
  db: GetStrongDb,
  query: string,
  filters: ExerciseFilters = {},
): Promise<Exercise[]> {
  const words = query.split(/\s+/).map(toSearchKey).filter(Boolean)
  const exercises = await db.exercises.toArray()
  return exercises
    .filter((exercise) => !exercise.archived)
    .filter((exercise) => !filters.group || exercise.group === filters.group)
    .filter((exercise) => !filters.muscle || exercise.primaryMuscles.includes(filters.muscle))
    .filter((exercise) => !filters.equipment || exercise.equipment === filters.equipment)
    .filter((exercise) => words.every((word) => toSearchKey(exercise.name).includes(word)))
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

export interface CustomExerciseInput {
  name: string
  group: MuscleGroup
  equipment: string
  primaryMuscles: Muscle[]
  secondaryMuscles: Muscle[]
  setType: SetType
  instructions?: string[]
}

async function assertNameIsAvailable(db: GetStrongDb, name: string, ownId?: string): Promise<void> {
  if (!name) throw new Error(t('exercises.errors.nameRequired'))
  const lowerName = name.toLowerCase()
  const exercises = await db.exercises.toArray()
  const isTaken = exercises.some(
    (exercise) => !exercise.archived && exercise.id !== ownId && exercise.name.toLowerCase() === lowerName,
  )
  if (isTaken) throw new Error(t('exercises.errors.nameTaken'))
}

export async function createCustomExercise(db: GetStrongDb, input: CustomExerciseInput): Promise<Exercise> {
  const name = input.name.trim()
  await assertNameIsAvailable(db, name)
  const exercise: Exercise = {
    ...input,
    name,
    id: newId(),
    instructions: input.instructions ?? [],
    isCustom: true,
    archived: false,
  }
  await db.exercises.add(exercise)
  return exercise
}

export async function hasLoggedSets(db: GetStrongDb, exerciseId: string): Promise<boolean> {
  return (await db.sets.where('exerciseId').equals(exerciseId).count()) > 0
}

export async function updateCustomExercise(
  db: GetStrongDb,
  id: string,
  patch: Partial<CustomExerciseInput>,
): Promise<void> {
  const exercise = await db.exercises.get(id)
  if (!exercise?.isCustom) throw new Error(t('exercises.errors.onlyCustomEdit'))
  const changes = { ...patch }
  if (patch.setType !== undefined && patch.setType !== exercise.setType && (await hasLoggedSets(db, id))) {
    throw new Error(t('exercises.errors.setTypeLocked'))
  }
  if (patch.name !== undefined) {
    changes.name = patch.name.trim()
    await assertNameIsAvailable(db, changes.name, id)
  }
  await db.exercises.update(id, changes)
}

export async function archiveExercise(db: GetStrongDb, id: string): Promise<void> {
  const exercise = await db.exercises.get(id)
  if (!exercise?.isCustom) throw new Error(t('exercises.errors.onlyCustomArchive'))
  await db.exercises.update(id, { archived: true })
}
