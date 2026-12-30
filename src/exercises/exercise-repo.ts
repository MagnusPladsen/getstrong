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

const MIN_FUZZY_LENGTH = 3
const LONG_WORD_LENGTH = 8

/** Letters a word may be off by and still match: none for short words, where a typo changes the meaning. */
function allowedTypos(word: string): number {
  if (word.length < MIN_FUZZY_LENGTH) return 0
  return word.length < LONG_WORD_LENGTH ? 1 : 2
}

/** Edit distance between two words (two swapped neighbours count as one), stopping early with `limit + 1` once it is clearly over the limit. */
function editDistance(first: string, second: string, limit: number): number {
  if (Math.abs(first.length - second.length) > limit) return limit + 1
  let beforePrevious: number[] = []
  let previous = Array.from({ length: second.length + 1 }, (_, index) => index)
  for (let row = 1; row <= first.length; row++) {
    const current = [row]
    for (let column = 1; column <= second.length; column++) {
      const replaced = previous[column - 1] + (first[row - 1] === second[column - 1] ? 0 : 1)
      let best = Math.min(replaced, previous[column] + 1, current[column - 1] + 1)
      const isSwapped = row > 1 && column > 1 && first[row - 1] === second[column - 2] && first[row - 2] === second[column - 1]
      if (isSwapped) best = Math.min(best, beforePrevious[column - 2] + 1)
      current.push(best)
    }
    if (Math.min(...current, ...previous) > limit) return limit + 1
    beforePrevious = previous
    previous = current
  }
  return previous[second.length]
}

/** Whether a typed word is a near miss for the start of one of the name's words: "bnch" finds "Bench". */
function isCloseToName(word: string, nameWords: string[]): boolean {
  const limit = allowedTypos(word)
  if (limit === 0) return false
  return nameWords.some((nameWord) => {
    for (let length = word.length - limit; length <= word.length + limit; length++) {
      if (length > 0 && length <= nameWord.length && editDistance(word, nameWord.slice(0, length), limit) <= limit) return true
    }
    return false
  })
}

/** Built-in exercise id → its English name, for finding a lift by the name known from English videos and plans. */
export type EnglishNames = ReadonlyMap<string, string>

export interface ExerciseSearchResult {
  /** Matches on the name as shown come first, then the ones found by their English name; each part by name. */
  exercises: Exercise[]
  /** Exercises found only by their English name. Lists that re-sort the result keep these after the others. */
  englishMatchIds: ReadonlySet<string>
}

function splitWords(name: string): string[] {
  return name.split(/[^\p{L}\p{N}]+/u).map(toSearchKey).filter(Boolean)
}

function hasEveryWord(name: string, words: string[]): boolean {
  const nameKey = toSearchKey(name)
  return words.every((word) => nameKey.includes(word))
}

function hasEveryWordRoughly(name: string, words: string[]): boolean {
  const nameKey = toSearchKey(name)
  const nameWords = splitWords(name)
  return words.every((word) => nameKey.includes(word) || isCloseToName(word, nameWords))
}

/**
 * Exercises whose name holds every typed word. When nothing matches exactly, small typos are forgiven,
 * so a search typed with one thumb between sets still finds the lift. With `englishNames` (the app runs in
 * another language) the English name counts as well: "squat" and "bnech pres" work in Polish too.
 */
export async function findExercises(
  db: GetStrongDb,
  query: string,
  filters: ExerciseFilters = {},
  englishNames?: EnglishNames,
): Promise<ExerciseSearchResult> {
  const words = query.split(/\s+/).map(toSearchKey).filter(Boolean)
  const exercises = await db.exercises.toArray()
  const candidates = exercises
    .filter((exercise) => !exercise.archived)
    .filter((exercise) => !filters.group || exercise.group === filters.group)
    .filter((exercise) => !filters.muscle || exercise.primaryMuscles.includes(filters.muscle))
    .filter((exercise) => !filters.equipment || exercise.equipment === filters.equipment)
    .sort((first, second) => first.name.localeCompare(second.name))
  if (words.length === 0) return { exercises: candidates, englishMatchIds: new Set() }

  function pick(matches: (name: string, words: string[]) => boolean): ExerciseSearchResult {
    const shown = candidates.filter((exercise) => matches(exercise.name, words))
    const shownIds = new Set(shown.map((exercise) => exercise.id))
    const english = candidates.filter((exercise) => {
      const englishName = exercise.isCustom ? undefined : englishNames?.get(exercise.id)
      return !shownIds.has(exercise.id) && englishName !== undefined && matches(englishName, words)
    })
    return { exercises: [...shown, ...english], englishMatchIds: new Set(english.map((exercise) => exercise.id)) }
  }

  const exact = pick(hasEveryWord)
  return exact.exercises.length > 0 ? exact : pick(hasEveryWordRoughly)
}

/** The exercises `findExercises` finds, in its order. */
export async function searchExercises(db: GetStrongDb, query: string, filters: ExerciseFilters = {}, englishNames?: EnglishNames): Promise<Exercise[]> {
  return (await findExercises(db, query, filters, englishNames)).exercises
}

/** Your own exercises that were archived, by name. They can be brought back from the Exercises page. */
export async function listArchivedExercises(db: GetStrongDb): Promise<Exercise[]> {
  const exercises = await db.exercises.toArray()
  return exercises.filter((exercise) => exercise.archived && exercise.isCustom).sort((first, second) => first.name.localeCompare(second.name))
}

/** Brings an archived exercise back. Resolves to false when another exercise took its name meanwhile. */
export async function restoreExercise(db: GetStrongDb, id: string): Promise<boolean> {
  const exercise = await db.exercises.get(id)
  if (!exercise) return false
  const lowerName = exercise.name.toLowerCase()
  const isTaken = (await db.exercises.toArray()).some((other) => !other.archived && other.id !== id && other.name.toLowerCase() === lowerName)
  if (isTaken) return false
  await db.exercises.update(id, { archived: false })
  return true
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
