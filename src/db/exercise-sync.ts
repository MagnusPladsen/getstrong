import { EXERCISE_TEXT_APPLIED_SETTING } from '@/exercises/exercise-language'
import { FAVORITES_SETTING } from '@/exercises/favorites-repo'
import type { GetStrongDb } from './db'
import { buildDefaultTemplates } from './seed'
import type { Exercise, Template } from './types'

export const EXERCISE_SEED_VERSION = 4
export const SEED_VERSION_SETTING = 'exerciseSeedVersion'

export const EXERCISE_MERGES: Readonly<Record<string, string>> = {
  'Barbell_Full_Squat': 'Barbell_Squat',
  'Wide-Grip_Barbell_Bench_Press': 'Barbell_Bench_Press_-_Medium_Grip',
  'Barbell_Ab_Rollout': 'Ab_Roller',
  'Seated_Dumbbell_Press': 'Dumbbell_Shoulder_Press',
  'Seated_Bent-Over_Rear_Delt_Raise': 'Reverse_Flyes',
  'Triceps_Pushdown_-_V-Bar_Attachment': 'Triceps_Pushdown',
  'Dips_-_Chest_Version': 'Dips_-_Triceps_Version',
  'Seated_Dumbbell_Curl': 'Dumbbell_Bicep_Curl',
  'Close-Grip_EZ_Bar_Curl': 'EZ-Bar_Curl',
  'Lying_T-Bar_Row': 'T-Bar_Row_with_Handle',
  'Close-Grip_Front_Lat_Pulldown': 'V-Bar_Pulldown',
  'Weighted_Pull_Ups': 'Pullups',
  'Barbell_Walking_Lunge': 'Barbell_Lunge',
  'Jogging_Treadmill': 'Running_Treadmill',
  'Recumbent_Bike': 'Bicycling_Stationary',
  'Smith_Machine_Bent_Over_Row': 'Bent_Over_Barbell_Row',
  'Barbell_Step_Ups': 'Dumbbell_Step_Ups',
}

async function mergeStickyNotes(db: GetStrongDb, fromId: string, toId: string): Promise<void> {
  const from = await db.stickyNotes.get(fromId)
  if (!from) return
  const to = await db.stickyNotes.get(toId)
  const text = to?.text.trim() ? `${to.text}\n\n${from.text}` : from.text
  await db.stickyNotes.put({ exerciseId: toId, text, updatedAt: Math.max(from.updatedAt, to?.updatedAt ?? 0) })
  await db.stickyNotes.delete(fromId)
}

async function remapFavorites(db: GetStrongDb, mergedId: (id: string) => string): Promise<void> {
  const row = await db.settings.get(FAVORITES_SETTING)
  if (!Array.isArray(row?.value)) return
  const ids = row.value.filter((id): id is string => typeof id === 'string').map(mergedId)
  await db.settings.put({ key: FAVORITES_SETTING, value: [...new Set(ids)] })
}

/** Moves every set, workout entry, template entry, sticky note and favourite from each key exercise to its value, then deletes the key exercises. */
export async function mergeExercises(db: GetStrongDb, merges: Readonly<Record<string, string>>): Promise<void> {
  const fromIds = Object.keys(merges)
  if (fromIds.length === 0) return
  const mergedId = (exerciseId: string) => merges[exerciseId] ?? exerciseId
  await db.sets.where('exerciseId').anyOf(fromIds).modify((set) => {
    set.exerciseId = mergedId(set.exerciseId)
  })
  await db.sessionExercises.where('exerciseId').anyOf(fromIds).modify((row) => {
    row.exerciseId = mergedId(row.exerciseId)
  })
  await db.templates.toCollection().modify((template) => {
    template.exercises = template.exercises.map((entry) => ({ ...entry, exerciseId: mergedId(entry.exerciseId) }))
  })
  for (const fromId of fromIds) await mergeStickyNotes(db, fromId, merges[fromId])
  await remapFavorites(db, mergedId)
  await db.exercises.bulkDelete(fromIds)
}

export function applyExerciseMerges(db: GetStrongDb): Promise<void> {
  return mergeExercises(db, EXERCISE_MERGES)
}

const LEGACY_DEFAULT_TEMPLATES: Readonly<Record<string, string[]>> = {
  'Push Day': ['Barbell_Bench_Press_-_Medium_Grip', 'Standing_Military_Press', 'Triceps_Pushdown'],
  'Pull Day': ['Wide-Grip_Lat_Pulldown', 'Seated_Cable_Rows', 'Dumbbell_Bicep_Curl'],
  'Leg Day': ['Barbell_Squat', 'Leg_Press', 'Barbell_Deadlift'],
}
const LEGACY_SET_COUNT = 3

function isUnchangedLegacyDefault(template: Template): boolean {
  const legacyIds = LEGACY_DEFAULT_TEMPLATES[template.name]
  if (!template.isDefault || !legacyIds) return false
  const ids = template.exercises.map((entry) => entry.exerciseId)
  const isSameExercises = ids.length === legacyIds.length && ids.every((id, index) => id === legacyIds[index])
  return isSameExercises && template.exercises.every((entry) => entry.sets === LEGACY_SET_COUNT)
}

export async function refreshDefaultTemplates(db: GetStrongDb, seed: Exercise[]): Promise<void> {
  const templates = await db.templates.toArray()
  const legacyIds = templates.filter(isUnchangedLegacyDefault).map((template) => template.id)
  await db.templates.where('id').anyOf(legacyIds).modify({ archived: true })
  const activeNames = new Set(
    templates.filter((template) => !template.archived && !legacyIds.includes(template.id)).map((template) => template.name),
  )
  const existingIds = new Set(templates.map((template) => template.id))
  await db.templates.bulkAdd(
    buildDefaultTemplates(seed).filter((template) => !activeNames.has(template.name) && !existingIds.has(template.id)),
  )
}

async function loadSeedExercises(): Promise<Exercise[]> {
  return (await import('@/exercises/exercise-seed.json')).default as Exercise[]
}

export async function syncBuiltInExercises(db: GetStrongDb): Promise<void> {
  const stored = await db.settings.get(SEED_VERSION_SETTING)
  if (typeof stored?.value === 'number' && stored.value >= EXERCISE_SEED_VERSION) return
  const seed = await loadSeedExercises()
  const tables = [db.exercises, db.sets, db.sessionExercises, db.templates, db.stickyNotes, db.settings]
  await db.transaction('rw', tables, async () => {
    if ((await db.exercises.count()) > 0) {
      await applyExerciseMerges(db)
      await db.exercises.bulkPut(seed)
      await db.settings.delete(EXERCISE_TEXT_APPLIED_SETTING)
      await refreshDefaultTemplates(db, seed)
    }
    await db.settings.put({ key: SEED_VERSION_SETTING, value: EXERCISE_SEED_VERSION })
  })
}
