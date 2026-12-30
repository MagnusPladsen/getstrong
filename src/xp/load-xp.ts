import { useSyncExternalStore } from 'react'
import { db as defaultDb, type GetStrongDb } from '@/db/db'
import type { SessionExercise, SetEntry } from '@/db/types'
import { onLaunchCacheReset } from '@/lib/launch-cache'
import { getSetting } from '@/settings/settings-repo'
import { computeXpProfile, type WorkoutInput, type XpInput, type XpProfile } from './xp-engine'
import { createXpStore, type XpData, type XpSource } from './xp-store'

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

/** The tables the XP input is read from, apart from settings. */
const XP_TABLES = ['sessions', 'sessionExercises', 'sets', 'exercises', 'templates', 'journal'] as const

function loadWeeklyGoal(db: GetStrongDb): Promise<number> {
  return getSetting<number>(db, WEEKLY_GOAL_KEY, DEFAULT_WEEKLY_GOAL)
}

export async function loadXpInput(db: GetStrongDb, now: number = Date.now()): Promise<XpInput> {
  return db.transaction('r', [...XP_TABLES.map((name) => db[name]), db.settings], async () => {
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
      weeklyGoal: await loadWeeklyGoal(db),
      now,
    }
  })
}

export async function loadXpProfile(db: GetStrongDb, now: number = Date.now()): Promise<XpProfile> {
  return computeXpProfile(await loadXpInput(db, now))
}

/** How the shared XP store reads a database. */
export const XP_SOURCE: XpSource = { loadInput: loadXpInput, tables: XP_TABLES, loadWeeklyGoal }

/** The one copy of the XP data every screen shares. See `createXpStore` for when it is read again. */
const xpStore = createXpStore(defaultDb, XP_SOURCE)
onLaunchCacheReset(xpStore.reset)

/**
 * Live finished workouts and XP profile; undefined only until the first load of this app launch has finished.
 * A screen that opens later gets the loaded data at once. After a workout, edit, import or sync it shows the
 * last data for a moment and swaps in the fresh one.
 */
export function useXpData(): XpData | undefined {
  return useSyncExternalStore(xpStore.subscribe, xpStore.getData)
}

/** Live XP profile; undefined only until the first load of this app launch has finished. */
export function useXpProfile(): XpProfile | undefined {
  return useXpData()?.profile
}
