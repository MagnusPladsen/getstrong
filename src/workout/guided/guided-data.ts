import type { GetStrongDb } from '@/db/db'
import type { Exercise } from '@/db/types'
import { getFavoriteIds } from '@/exercises/favorites-repo'
import { traitsOf, type GuidedTarget } from './exercise-traits'

export type SuggestionArea = 'lower' | 'push' | 'pull'

export interface MuscleSuggestion {
  area: SuggestionArea
  /** Whole days since the area was last trained, or undefined when it never was. */
  days?: number
}

export interface GuidedData {
  /** Every exercise that is not archived, custom ones included. */
  exercises: Exercise[]
  favoriteIds: Set<string>
  /** How many finished workouts each exercise has a completed set in. */
  doneCounts: Map<string, number>
  suggestion?: MuscleSuggestion
}

const AREA_OF_TARGET: Readonly<Partial<Record<GuidedTarget, SuggestionArea>>> = {
  legs: 'lower',
  glutes: 'lower',
  chest: 'push',
  shoulders: 'push',
  triceps: 'push',
  back: 'pull',
  biceps: 'pull',
}
const AREAS: readonly SuggestionArea[] = ['lower', 'push', 'pull']
const DAY_MS = 86_400_000
/** A gap shorter than this is normal rest, not something to point out. */
const MIN_SUGGESTION_DAYS = 4
/** "You have not trained legs yet" only makes sense once there is a little history. */
const MIN_WORKOUTS_FOR_NEVER = 3

/** The area left alone the longest, when that is long enough to be worth a nudge. */
export function suggestArea(lastTrainedAt: ReadonlyMap<SuggestionArea, number>, finishedCount: number, now: number): MuscleSuggestion | undefined {
  if (finishedCount === 0) return undefined
  const never = AREAS.find((area) => !lastTrainedAt.has(area))
  if (never && finishedCount >= MIN_WORKOUTS_FOR_NEVER) return { area: never }
  const rested = AREAS.flatMap((area) => {
    const trainedAt = lastTrainedAt.get(area)
    return trainedAt === undefined ? [] : [{ area, days: Math.floor((now - trainedAt) / DAY_MS) }]
  }).sort((first, second) => second.days - first.days)[0]
  return rested && rested.days >= MIN_SUGGESTION_DAYS ? rested : undefined
}

/** Everything Start with help reads from the person's own data, in one pass over the tables. */
export async function loadGuidedData(db: GetStrongDb, now: number = Date.now()): Promise<GuidedData> {
  const [allExercises, favoriteIds, sessions, sets] = await Promise.all([db.exercises.toArray(), getFavoriteIds(db), db.sessions.toArray(), db.sets.toArray()])
  const finishedAt = new Map(sessions.flatMap((session) => (session.endedAt === undefined ? [] : [[session.id, session.startedAt] as const])))
  const areaByExercise = new Map(allExercises.map((exercise) => [exercise.id, AREA_OF_TARGET[traitsOf(exercise)?.target ?? 'core']]))
  const seen = new Set<string>()
  const doneCounts = new Map<string, number>()
  const lastTrainedAt = new Map<SuggestionArea, number>()
  for (const { exerciseId, sessionId, done } of sets) {
    const startedAt = finishedAt.get(sessionId)
    if (!done || startedAt === undefined) continue
    const area = areaByExercise.get(exerciseId)
    if (area) lastTrainedAt.set(area, Math.max(lastTrainedAt.get(area) ?? 0, startedAt))
    const key = `${sessionId}:${exerciseId}`
    if (seen.has(key)) continue
    seen.add(key)
    doneCounts.set(exerciseId, (doneCounts.get(exerciseId) ?? 0) + 1)
  }
  return {
    exercises: allExercises.filter((exercise) => !exercise.archived),
    favoriteIds,
    doneCounts,
    suggestion: suggestArea(lastTrainedAt, finishedAt.size, now),
  }
}
