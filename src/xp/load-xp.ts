import { useLiveQuery } from 'dexie-react-hooks'
import { db as defaultDb, type GetStrongDb } from '@/db/db'
import type { SessionExercise, SetEntry } from '@/db/types'
import { getSetting } from '@/settings/settings-repo'
import { computeXpProfile, type WorkoutInput, type XpInput, type XpProfile } from './xp-engine'

export const WEEKLY_GOAL_KEY = 'weeklyGoal'
export const DEFAULT_WEEKLY_GOAL = 3

function groupBySession<Row extends { sessionId: string }>(rows: Row[]): Map<string, Row[]> {
  const groups = new Map<string, Row[]>()
  for (const row of rows) {
    const group = groups.get(row.sessionId)
    if (group) group.push(row)
    else groups.set(row.sessionId, [row])
  }
  return groups
}

export async function loadXpInput(db: GetStrongDb, now: number = Date.now()): Promise<XpInput> {
  return db.transaction('r', [db.sessions, db.sessionExercises, db.sets, db.exercises, db.templates, db.journal, db.settings], async () => {
    const sessions = (await db.sessions.toArray()).filter((session) => session.endedAt !== undefined)
    const exercises = await db.exercises.toArray()
    const exerciseById = new Map(exercises.map((exercise) => [exercise.id, exercise]))
    const sessionExercises = groupBySession<SessionExercise>(await db.sessionExercises.toArray())
    const sets = groupBySession<SetEntry>(await db.sets.toArray())
    const workouts: WorkoutInput[] = sessions.map((session) => {
      const sessionSets = sets.get(session.id) ?? []
      const entries = (sessionExercises.get(session.id) ?? []).flatMap((sessionExercise) => {
        const exercise = exerciseById.get(sessionExercise.exerciseId)
        if (!exercise) return []
        return [{ exercise, sets: sessionSets.filter((set) => set.sessionExerciseId === sessionExercise.id) }]
      })
      return { session, entries }
    })
    return {
      workouts,
      sources: { templates: await db.templates.toArray(), exercises, journal: await db.journal.toArray() },
      weeklyGoal: await getSetting<number>(db, WEEKLY_GOAL_KEY, DEFAULT_WEEKLY_GOAL),
      now,
    }
  })
}

export async function loadXpProfile(db: GetStrongDb, now: number = Date.now()): Promise<XpProfile> {
  return computeXpProfile(await loadXpInput(db, now))
}

/** The profile from the last finished load, shown while a screen that just opened runs its own. */
let lastLoadedProfile: XpProfile | undefined

async function loadAndRememberProfile(): Promise<XpProfile> {
  lastLoadedProfile = await loadXpProfile(defaultDb)
  return lastLoadedProfile
}

/**
 * Live XP profile; undefined only until the first load of this app launch has finished.
 * Working it out reads every workout, so a screen that opens later starts from the last result
 * instead of a blank page, and swaps in the fresh one a moment after.
 */
export function useXpProfile(): XpProfile | undefined {
  return useLiveQuery(loadAndRememberProfile, []) ?? lastLoadedProfile
}
