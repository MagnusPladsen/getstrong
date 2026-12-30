import type { GetStrongDb } from '@/db/db'
import type { Session, Template } from '@/db/types'
import { orderStartTemplates } from '@/home/start-templates'
import { listTemplates } from '@/templates/template-repo'

export interface StartChoicesData {
  /** How many templates the "From a template" drawer holds. */
  templateCount: number
  /** How many finished workouts there are to repeat. */
  workoutCount: number
}

/** What the start chooser shows on its two drawer buttons: how much is behind each. */
export async function loadStartChoices(db: GetStrongDb): Promise<StartChoicesData> {
  const [templates, sessions] = await Promise.all([listTemplates(db), db.sessions.toArray()])
  return { templateCount: templates.length, workoutCount: sessions.filter((session) => session.endedAt !== undefined).length }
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

/** The latest finished workouts, newest first, with how many exercises each had. */
export async function loadPastWorkouts(db: GetStrongDb, limit: number = PAST_WORKOUT_LIMIT): Promise<PastWorkout[]> {
  const finished = (await db.sessions.toArray()).filter((session) => session.endedAt !== undefined)
  const latest = finished.sort((first, second) => second.startedAt - first.startedAt).slice(0, limit)
  const sessionExercises = await db.sessionExercises.where('sessionId').anyOf(latest.map((session) => session.id)).toArray()
  const counts = new Map<string, number>()
  for (const { sessionId } of sessionExercises) counts.set(sessionId, (counts.get(sessionId) ?? 0) + 1)
  return latest.map((session) => ({ session, exerciseCount: counts.get(session.id) ?? 0 }))
}
