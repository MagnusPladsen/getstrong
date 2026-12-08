import type { GetStrongDb } from '@/db/db'
import { getSetting, setSetting } from '@/settings/settings-repo'

const REST_MIN_SEC = 30
const REST_MAX_SEC = 300
const REST_STEP_SEC = 15

export const DEFAULT_REST_SETTING = 'restDefaultSec'
export const DEFAULT_REST_SEC = 90
export const EXERCISE_REST_SETTING = 'restByExercise'
/** Stored per exercise to mean "don't start a rest after this exercise". */
export const REST_OFF = 0

export const REST_OPTIONS = Array.from(
  { length: (REST_MAX_SEC - REST_MIN_SEC) / REST_STEP_SEC + 1 },
  (_, index) => REST_MIN_SEC + index * REST_STEP_SEC,
)

export function getDefaultRest(db: GetStrongDb): Promise<number> {
  return getSetting<number>(db, DEFAULT_REST_SETTING, DEFAULT_REST_SEC)
}

export async function getExerciseRests(db: GetStrongDb): Promise<Map<string, number>> {
  const stored = await getSetting<unknown>(db, EXERCISE_REST_SETTING, {})
  if (typeof stored !== 'object' || stored === null) return new Map()
  return new Map(
    Object.entries(stored).filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] >= 0),
  )
}

export function setExerciseRest(db: GetStrongDb, exerciseId: string, seconds: number | undefined): Promise<void> {
  return db.transaction('rw', db.settings, async () => {
    const rests = await getExerciseRests(db)
    if (seconds === undefined) rests.delete(exerciseId)
    else rests.set(exerciseId, seconds)
    await setSetting(db, EXERCISE_REST_SETTING, Object.fromEntries(rests))
  })
}
