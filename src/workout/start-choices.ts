import type { GetStrongDb } from '@/db/db'
import type { Session, Template } from '@/db/types'
import { getCommunityStats, popularTemplateIds } from '@/community/community-stats'
import { orderStartTemplates, pickStartTemplates } from '@/home/start-templates'
import { listTemplates } from '@/templates/template-repo'

/** How many rows each short list on the Workout page holds. The drawers hold the rest. */
export const START_LIST_LIMIT = 3

export interface StartChoicesData {
  /** How many templates the "From a template" drawer holds. */
  templateCount: number
  /** How many finished workouts there are to repeat. */
  workoutCount: number
  /** The few templates listed on the Workout page: your own first, then built-in ones to fill. */
  templates: Template[]
  /** The latest finished workouts, listed on the Workout page. */
  workouts: PastWorkout[]
}

/**
 * Everything the start chooser shows, read in one go so the page never fills in piece by piece:
 * how much is behind each drawer button, and the short lists under them.
 */
export async function loadStartChoices(db: GetStrongDb): Promise<StartChoicesData> {
  const [templates, sessions, community] = await Promise.all([listTemplates(db), db.sessions.toArray(), getCommunityStats(db)])
  const finished = sessions.filter((session) => session.endedAt !== undefined)
  return {
    templateCount: templates.length,
    workoutCount: finished.length,
    templates: pickStartTemplates(templates, sessions, popularTemplateIds(community), START_LIST_LIMIT),
    workouts: await latestWorkouts(db, finished, START_LIST_LIMIT),
  }
}

export interface StartTemplates {
  /** The person's own templates, most recently used first. */
  own: Template[]
  /** The built-in templates, most recently used first. */
  builtIn: Template[]
}

/** Every template the drawer lists: your own first, then the built-in ones. */
export async function loadStartTemplates(db: GetStrongDb): Promise<StartTemplates> {
  const [templates, sessions] = await Promise.all([listTemplates(db), db.sessions.toArray()])
  const ordered = orderStartTemplates(templates, sessions)
  return { own: ordered.filter((template) => !template.isDefault), builtIn: ordered.filter((template) => template.isDefault) }
}

export interface PastWorkout {
  session: Session
  exerciseCount: number
}

/** How many past workouts the repeat drawer lists. Older ones are in History. */
export const PAST_WORKOUT_LIMIT = 30

async function latestWorkouts(db: GetStrongDb, finished: Session[], limit: number): Promise<PastWorkout[]> {
  const latest = finished.sort((first, second) => second.startedAt - first.startedAt).slice(0, limit)
  const sessionExercises = await db.sessionExercises.where('sessionId').anyOf(latest.map((session) => session.id)).toArray()
  const counts = new Map<string, number>()
  for (const { sessionId } of sessionExercises) counts.set(sessionId, (counts.get(sessionId) ?? 0) + 1)
  return latest.map((session) => ({ session, exerciseCount: counts.get(session.id) ?? 0 }))
}

/** The latest finished workouts, newest first, with how many exercises each had. */
export async function loadPastWorkouts(db: GetStrongDb, limit: number = PAST_WORKOUT_LIMIT): Promise<PastWorkout[]> {
  const finished = (await db.sessions.toArray()).filter((session) => session.endedAt !== undefined)
  return latestWorkouts(db, finished, limit)
}
