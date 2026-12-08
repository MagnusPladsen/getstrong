import { newId, type GetStrongDb } from '@/db/db'
import type { Session, SessionExercise, SetEntry, TemplateExercise } from '@/db/types'
import { dropLoneSupersets } from './superset'

export interface SessionPlan {
  session: Session
  entries: TemplateExercise[]
}

function toPlanEntry(sessionExercise: SessionExercise, sets: SetEntry[], supersetIds: Map<string, string>): TemplateExercise {
  const warmupSets = sets.filter((set) => set.kind === 'warmup').length
  const entry: TemplateExercise = { exerciseId: sessionExercise.exerciseId, sets: sets.length }
  if (warmupSets > 0) entry.warmupSets = warmupSets
  if (sessionExercise.supersetId) {
    if (!supersetIds.has(sessionExercise.supersetId)) supersetIds.set(sessionExercise.supersetId, newId())
    entry.supersetId = supersetIds.get(sessionExercise.supersetId)
  }
  return entry
}

/** Reads a workout as template-style entries: exercise order, set and warm-up counts, supersets with fresh ids. */
export async function loadSessionPlan(db: GetStrongDb, sessionId: string): Promise<SessionPlan> {
  const session = await db.sessions.get(sessionId)
  if (!session) throw new Error('Workout not found')
  const sessionExercises = await db.sessionExercises.where('sessionId').equals(sessionId).sortBy('order')
  const sets = await db.sets.where('sessionId').equals(sessionId).toArray()
  const supersetIds = new Map<string, string>()
  const entries = sessionExercises.flatMap((sessionExercise) => {
    const exerciseSets = sets.filter((set) => set.sessionExerciseId === sessionExercise.id)
    return exerciseSets.length > 0 ? [toPlanEntry(sessionExercise, exerciseSets, supersetIds)] : []
  })
  return { session, entries: dropLoneSupersets(entries) }
}
