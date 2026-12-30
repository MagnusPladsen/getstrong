import type { GetStrongDb } from '@/db/db'
import type { Session, Template } from '@/db/types'
import { getExerciseRests, setExerciseRest } from '@/rest-timer/rest-options'
import { startSession, type PlanEntry } from '@/session/session-repo'
import { createTemplate, updateTemplate } from '@/templates/template-repo'
import type { PlanItem } from './generator'

/** A plan row as the entry a workout or a template is built from: warm-up sets count as sets, as in templates. */
export function toPlanEntry(item: PlanItem): PlanEntry {
  const entry: PlanEntry = { exerciseId: item.exerciseId, sets: item.sets + item.warmupSets }
  if (item.warmupSets > 0) entry.warmupSets = item.warmupSets
  if (item.durationSec !== undefined) entry.durationSec = item.durationSec
  if (item.repsLow !== undefined) entry.reps = item.repsLow
  if (item.repsLow !== undefined && item.repsHigh !== undefined && item.repsHigh > item.repsLow) entry.repsTo = item.repsHigh
  return entry
}

/** Gives each planned exercise its suggested rest, unless the person already chose a rest time for it. */
async function applySuggestedRests(db: GetStrongDb, items: readonly PlanItem[]): Promise<void> {
  const chosen = await getExerciseRests(db)
  for (const item of items) {
    if (!chosen.has(item.exerciseId)) await setExerciseRest(db, item.exerciseId, item.restSec)
  }
}

/**
 * Starts a workout from a suggested plan, the same way a template does: last time's weights and reps fill in
 * where there are any, the suggested reps where the exercise is new. Throws when a workout is already open.
 */
export async function startGuidedWorkout(db: GetStrongDb, name: string, items: readonly PlanItem[], now?: number): Promise<Session> {
  const session = await startSession(db, { plan: { name, entries: items.map(toPlanEntry) }, now })
  await applySuggestedRests(db, items)
  return session
}

/** Saves a suggested plan as one of the person's own templates, with its sets and target reps. */
export async function savePlanAsTemplate(db: GetStrongDb, name: string, items: readonly PlanItem[]): Promise<Template> {
  const template = await createTemplate(db, name)
  const exercises = items.map(toPlanEntry)
  await updateTemplate(db, template.id, { exercises })
  return { ...template, exercises }
}
