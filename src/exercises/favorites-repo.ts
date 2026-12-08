import type { GetStrongDb } from '@/db/db'
import { getSetting, setSetting } from '@/settings/settings-repo'
import { EXERCISE_SORTS, type ExerciseSort } from './exercise-ordering'

export const FAVORITES_SETTING = 'favoriteExerciseIds'
export const EXERCISE_SORT_SETTING = 'exerciseSort'

export async function getFavoriteIds(db: GetStrongDb): Promise<Set<string>> {
  const ids = await getSetting<unknown>(db, FAVORITES_SETTING, [])
  return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [])
}

export async function toggleFavorite(db: GetStrongDb, exerciseId: string): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    const ids = await getFavoriteIds(db)
    if (ids.has(exerciseId)) ids.delete(exerciseId)
    else ids.add(exerciseId)
    await setSetting(db, FAVORITES_SETTING, [...ids])
  })
}

export async function getExerciseSort(db: GetStrongDb): Promise<ExerciseSort> {
  const sort = await getSetting<unknown>(db, EXERCISE_SORT_SETTING, 'name')
  return EXERCISE_SORTS.find((option) => option === sort) ?? 'name'
}

export function setExerciseSort(db: GetStrongDb, sort: ExerciseSort): Promise<void> {
  return setSetting(db, EXERCISE_SORT_SETTING, sort)
}
