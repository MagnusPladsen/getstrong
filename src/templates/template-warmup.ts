import type { GetStrongDb } from '@/db/db'
import type { Exercise } from '@/db/types'
import { toPlanEntry } from '@/workout/guided/start-guided'
import { buildWarmupItem, isWarmupExercise, warmupOptions } from '@/workout/guided/warmup'
import type { TemplateEntry } from './use-template-rows'

/** Kit a person may well have at home. A template that needs nothing else gets a warm-up that needs no machine. */
const HOME_EQUIPMENT: ReadonlySet<string> = new Set(['body only', 'bands', 'dumbbell', 'kettlebells'])

/** True when a template already starts with a warm-up: cardio first, the way the built-in templates start with a jog. */
export function startsWithWarmup(first: Exercise | undefined): boolean {
  return first !== undefined && isWarmupExercise(first)
}

/** True when every exercise can be done at home, so jumping jacks fit better than a treadmill. */
export function isHomeTemplate(exercises: readonly Exercise[]): boolean {
  return exercises.length > 0 && exercises.every((exercise) => HOME_EQUIPMENT.has(exercise.equipment.trim().toLowerCase()))
}

export interface SuggestedWarmup {
  exercise: Exercise
  entry: TemplateEntry
}

/** The warm-up "Add a warm-up" puts first: the same short, easy cardio a Start with help plan begins with. */
export async function suggestTemplateWarmup(db: GetStrongDb, templateExercises: readonly Exercise[]): Promise<SuggestedWarmup | undefined> {
  const exercises = await db.exercises.toArray()
  const equipment = isHomeTemplate(templateExercises) ? [] : (['gym'] as const)
  const [exercise] = warmupOptions({ targets: [], equipment, exercises })
  return exercise && { exercise, entry: toPlanEntry(buildWarmupItem(exercise)) }
}
