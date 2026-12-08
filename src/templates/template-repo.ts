import { newId, type GetStrongDb } from '@/db/db'
import { dropLoneSupersets } from '@/session/superset'
import type { SessionExercise, SetEntry, Template, TemplateExercise } from '@/db/types'

export const MIN_TEMPLATE_SETS = 1
export const MAX_TEMPLATE_SETS = 10

function requireName(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Name is required')
  return trimmed
}

export async function listTemplates(db: GetStrongDb): Promise<Template[]> {
  const templates = await db.templates.toArray()
  return templates
    .filter((template) => !template.archived)
    .sort(
      (first, second) =>
        Number(second.isDefault) - Number(first.isDefault) || first.name.localeCompare(second.name),
    )
}

export async function createTemplate(db: GetStrongDb, name: string): Promise<Template> {
  const template: Template = {
    id: newId(),
    name: requireName(name),
    isDefault: false,
    archived: false,
    exercises: [],
    updatedAt: Date.now(),
  }
  await db.templates.add(template)
  return template
}

export async function updateTemplate(
  db: GetStrongDb,
  id: string,
  patch: { name?: string; exercises?: Template['exercises'] },
): Promise<void> {
  const changes: Partial<Template> = { ...patch, updatedAt: Date.now() }
  if (patch.name !== undefined) changes.name = requireName(patch.name)
  await db.templates.update(id, changes)
}

export function changeTemplateExercises(
  db: GetStrongDb,
  id: string,
  change: (exercises: Template['exercises']) => Template['exercises'],
): Promise<void> {
  return db.transaction('rw', db.templates, async () => {
    const template = await db.templates.get(id)
    if (!template) return
    await db.templates.update(id, { exercises: change(template.exercises), updatedAt: Date.now() })
  })
}

export async function duplicateTemplate(db: GetStrongDb, id: string): Promise<Template> {
  const source = await db.templates.get(id)
  if (!source) throw new Error('Template not found')
  const copy: Template = {
    ...source,
    id: newId(),
    name: `${source.name} (copy)`,
    isDefault: false,
    exercises: source.exercises.map((entry) => ({ ...entry })),
    updatedAt: Date.now(),
  }
  await db.templates.add(copy)
  return copy
}

export async function archiveTemplate(db: GetStrongDb, id: string): Promise<void> {
  await db.templates.update(id, { archived: true, updatedAt: Date.now() })
}

function toTemplateExercise(sessionExercise: SessionExercise, sets: SetEntry[], supersetIds: Map<string, string>): TemplateExercise {
  const warmupSets = sets.filter((set) => set.kind === 'warmup').length
  const setCount = Math.min(Math.max(sets.length, MIN_TEMPLATE_SETS), MAX_TEMPLATE_SETS)
  const entry: TemplateExercise = { exerciseId: sessionExercise.exerciseId, sets: setCount }
  if (warmupSets > 0) entry.warmupSets = warmupSets
  if (sessionExercise.supersetId) {
    if (!supersetIds.has(sessionExercise.supersetId)) supersetIds.set(sessionExercise.supersetId, newId())
    entry.supersetId = supersetIds.get(sessionExercise.supersetId)
  }
  return entry
}

export function createTemplateFromSession(db: GetStrongDb, sessionId: string): Promise<Template> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets, db.templates], async () => {
    const session = await db.sessions.get(sessionId)
    if (!session) throw new Error('Workout not found')
    const sessionExercises = await db.sessionExercises.where('sessionId').equals(sessionId).sortBy('order')
    const sets = await db.sets.where('sessionId').equals(sessionId).toArray()
    const supersetIds = new Map<string, string>()
    const exercises = dropLoneSupersets(sessionExercises.flatMap((sessionExercise) => {
      const exerciseSets = sets.filter((set) => set.sessionExerciseId === sessionExercise.id)
      return exerciseSets.length > 0 ? [toTemplateExercise(sessionExercise, exerciseSets, supersetIds)] : []
    }))
    const template = await createTemplate(db, session.name)
    await db.templates.update(template.id, { exercises })
    return { ...template, exercises }
  })
}
