import { newId, type GetStrongDb } from '@/db/db'
import type { Template } from '@/db/types'
import { t, intlLocale } from '@/i18n/translate'
import { loadSessionPlan } from '@/session/session-plan'
import { dropLoneSupersets } from '@/session/superset'
import { templateDisplayName, workoutDisplayName } from './template-display-name'

export const MIN_TEMPLATE_SETS = 1
export const MAX_TEMPLATE_SETS = 10
export const MAX_TARGET_REPS = 100

/**
 * The target reps of an entry as they are stored: whole numbers from 1 to 100, `repsTo` only above `reps`.
 * Anything else leaves the entry without that field.
 */
export function withTargetReps<Entry extends Template['exercises'][number]>(entry: Entry, reps: number | undefined, repsTo: number | undefined): Entry {
  const { reps: _reps, repsTo: _repsTo, ...rest } = entry
  const next = { ...rest } as Entry
  const isValid = (value: number | undefined): value is number => value !== undefined && Number.isInteger(value) && value >= 1 && value <= MAX_TARGET_REPS
  const low = isValid(reps) ? reps : isValid(repsTo) ? repsTo : undefined
  if (low === undefined) return next
  next.reps = low
  if (isValid(repsTo) && repsTo > low) next.repsTo = repsTo
  return next
}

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
        Number(second.isDefault) - Number(first.isDefault) ||
        templateDisplayName(first).localeCompare(templateDisplayName(second), intlLocale()),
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
    name: t('templates.copyName', { name: templateDisplayName(source) }),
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

/** Brings an archived template back into the list, e.g. for Undo. */
export async function unarchiveTemplate(db: GetStrongDb, id: string): Promise<void> {
  await db.templates.update(id, { archived: false, updatedAt: Date.now() })
}

/** Archived templates you can restore, newest first. New templates that were left empty and unnamed are skipped. */
export async function listArchivedTemplates(db: GetStrongDb): Promise<Template[]> {
  const templates = await db.templates.toArray()
  return templates
    .filter((template) => template.archived && !isUntouched(template))
    .sort((first, second) => second.updatedAt - first.updatedAt)
}

/** The name a new, still untouched template gets, in the active language. */
export function newTemplateName(): string {
  return t('templates.newName')
}

/**
 * Placeholder names in every language, so a template made on another device still counts as untouched.
 * Written out because only the active language's texts are loaded. A test keeps this in step with
 * `templates.newName` in every catalog.
 */
export const PLACEHOLDER_NAMES: ReadonlySet<string> = new Set(['New template', 'Ny mal', 'Nowy szablon'])

/** True for a template of your own that still has its placeholder name and no exercises. */
function isUntouched(template: Template): boolean {
  return !template.isDefault && PLACEHOLDER_NAMES.has(template.name) && template.exercises.length === 0
}

/** Archives a template that was created but never named or given exercises. */
export async function discardUntouchedTemplate(db: GetStrongDb, id: string): Promise<void> {
  const template = await db.templates.get(id)
  if (!template || template.archived || !isUntouched(template)) return
  await archiveTemplate(db, id)
}

/** Keeps every set count inside what a template allows. */
function withTemplateSetLimits(entries: Template['exercises']): Template['exercises'] {
  return entries.map((entry) => ({ ...entry, sets: Math.min(Math.max(entry.sets, MIN_TEMPLATE_SETS), MAX_TEMPLATE_SETS) }))
}

/** Saves a workout as a new template, named after the workout unless `name` is given. */
export function createTemplateFromSession(db: GetStrongDb, sessionId: string, name?: string): Promise<Template> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets, db.templates], async () => {
    const { session, entries } = await loadSessionPlan(db, sessionId)
    const exercises = withTemplateSetLimits(entries)
    const template = await createTemplate(db, name ?? workoutDisplayName(session))
    await db.templates.update(template.id, { exercises })
    return { ...template, exercises }
  })
}

/** True for the warm-up the app puts first in a workout when you pick one at the start: it is not part of the template. */
function isAddedWarmup(first: Template['exercises'][number] | undefined, template: Pick<Template, 'exercises'>): boolean {
  if (!first || first.sets !== (first.warmupSets ?? 0)) return false
  return template.exercises[0]?.exerciseId !== first.exerciseId
}

/**
 * A workout's entries as `template` would store them: without the warm-up added at the start,
 * with set counts inside the limits, and with the planned duration and target reps each exercise already had.
 */
export function sessionEntriesForTemplate(entries: Template['exercises'], template: Pick<Template, 'exercises'>): Template['exercises'] {
  const kept = isAddedWarmup(entries[0], template) ? entries.slice(1) : entries
  const planned = new Map(template.exercises.map((entry) => [entry.exerciseId, entry]))
  return dropLoneSupersets(withTemplateSetLimits(kept)).map((entry) => {
    const before = planned.get(entry.exerciseId)
    const durationSec = entry.durationSec ?? before?.durationSec
    const next = withTargetReps(entry, entry.reps ?? before?.reps, entry.reps === undefined ? before?.repsTo : entry.repsTo)
    return durationSec === undefined ? next : { ...next, durationSec }
  })
}

/** Each entry's superset as the position of the first exercise in it, so two plans compare without their ids. */
function supersetShape(entries: Template['exercises']): (number | undefined)[] {
  return entries.map((entry) => (entry.supersetId ? entries.findIndex((other) => other.supersetId === entry.supersetId) : undefined))
}

/** True when two exercise lists plan the same workout: same exercises in the same order, set counts and supersets. */
export function isSameTemplatePlan(first: Template['exercises'], second: Template['exercises']): boolean {
  if (first.length !== second.length) return false
  const firstShape = supersetShape(first)
  const secondShape = supersetShape(second)
  return first.every((entry, index) => {
    const other = second[index]
    return (
      entry.exerciseId === other.exerciseId &&
      entry.sets === other.sets &&
      (entry.warmupSets ?? 0) === (other.warmupSets ?? 0) &&
      firstShape[index] === secondShape[index]
    )
  })
}

/**
 * Makes a template match a workout: same exercises, order, set counts and supersets.
 * Resolves with the template's old exercise list, so `updateTemplate` can put it back.
 */
export function updateTemplateFromSession(db: GetStrongDb, templateId: string, sessionId: string): Promise<Template['exercises']> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets, db.templates], async () => {
    const template = await db.templates.get(templateId)
    if (!template || template.archived) throw new Error('Template not found')
    const { entries } = await loadSessionPlan(db, sessionId)
    await db.templates.update(templateId, { exercises: sessionEntriesForTemplate(entries, template), updatedAt: Date.now() })
    return template.exercises
  })
}
