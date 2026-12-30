import type { GetStrongDb } from '@/db/db'
import type { Template } from '@/db/types'
import { listRecentWorkouts, type RecentWorkout } from '@/home/recent-workouts'
import { orderStartTemplates } from '@/home/start-templates'
import { listTemplates } from '@/templates/template-repo'

export interface StartChoicesData {
  /** The first templates to offer: your own, then built-in, most recently used first. */
  templates: Template[]
  /** How many templates there are in all, for the "All templates" link. */
  templateTotal: number
  /** The latest finished workouts, newest first. */
  workouts: RecentWorkout[]
}

/** What the start chooser lists: a few templates and the latest finished workouts. */
export async function loadStartChoices(db: GetStrongDb, templateCount: number, workoutCount: number): Promise<StartChoicesData> {
  const [templates, sessions, workouts] = await Promise.all([listTemplates(db), db.sessions.toArray(), listRecentWorkouts(db, workoutCount)])
  const ordered = orderStartTemplates(templates, sessions)
  return { templates: ordered.slice(0, templateCount), templateTotal: ordered.length, workouts }
}
