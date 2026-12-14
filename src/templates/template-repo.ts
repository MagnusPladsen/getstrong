import { newId, type GetStrongDb } from '@/db/db'
import type { Template } from '@/db/types'
import { t, intlLocale, messagesIn } from '@/i18n/translate'
import { LOCALES } from '@/i18n/locales'
import { loadSessionPlan } from '@/session/session-plan'
import { templateDisplayName, workoutDisplayName } from './template-display-name'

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

/** The name a new, still untouched template gets, in the active language. */
export function newTemplateName(): string {
  return t('templates.newName')
}

/** Placeholder names in every language, so a template made on another device still counts as untouched. */
const PLACEHOLDER_NAMES = new Set(LOCALES.map((locale) => messagesIn(locale).templates.newName))

/** Archives a template that was created but never named or given exercises. */
export async function discardUntouchedTemplate(db: GetStrongDb, id: string): Promise<void> {
  const template = await db.templates.get(id)
  if (!template || template.archived || template.isDefault) return
  if (!PLACEHOLDER_NAMES.has(template.name) || template.exercises.length > 0) return
  await archiveTemplate(db, id)
}

export function createTemplateFromSession(db: GetStrongDb, sessionId: string): Promise<Template> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets, db.templates], async () => {
    const { session, entries } = await loadSessionPlan(db, sessionId)
    const exercises = entries.map((entry) => ({
      ...entry,
      sets: Math.min(Math.max(entry.sets, MIN_TEMPLATE_SETS), MAX_TEMPLATE_SETS),
    }))
    const template = await createTemplate(db, workoutDisplayName(session))
    await db.templates.update(template.id, { exercises })
    return { ...template, exercises }
  })
}
