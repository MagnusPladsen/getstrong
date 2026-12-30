import type { GetStrongDb } from '@/db/db'
import type { SetEntry } from '@/db/types'
import { onLaunchCacheReset } from '@/lib/launch-cache'
import { loadExerciseHistory, type SessionSets } from '@/progress/progress-data'
import { getPreviousSets } from './prefill'

/** What an exercise did in earlier, finished workouts: last time's sets and every session's working sets. */
export interface ExercisePast {
  previousSets: SetEntry[]
  history: SessionSets[]
}

const pastByKey = new Map<string, Promise<ExercisePast>>()
onLaunchCacheReset(forgetExercisePasts)

/**
 * Earlier workouts cannot change by ticking or typing in the open one, and reading them takes every set the
 * exercise ever had. So each exercise is read once per visit to the workout screen instead of on every change.
 */
export function loadExercisePast(db: GetStrongDb, sessionId: string, exerciseId: string): Promise<ExercisePast> {
  const key = `${db.name}/${sessionId}/${exerciseId}`
  let past = pastByKey.get(key)
  if (!past) {
    past = Promise.all([getPreviousSets(db, exerciseId, sessionId), loadExerciseHistory(db, exerciseId)]).then(([previousSets, history]) => ({ previousSets, history }))
    past.catch(() => pastByKey.delete(key))
    pastByKey.set(key, past)
  }
  return past
}

/** Makes the next `loadExercisePast` read the database again. The workout screen calls it when it closes. */
export function forgetExercisePasts(): void {
  pastByKey.clear()
}
