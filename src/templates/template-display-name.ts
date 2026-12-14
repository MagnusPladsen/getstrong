import type { Session, Template } from '@/db/types'
import { DEFAULT_TEMPLATES, defaultTemplateId } from '@/exercises/default-templates'
import { messages } from '@/i18n/translate'

/** Default template id → the English name stored in the database and synced. */
const STORED_DEFAULT_NAMES = new Map(DEFAULT_TEMPLATES.map((definition) => [defaultTemplateId(definition.name), definition.name]))

/** The built-in name in the active language, when `id` is a default template still carrying its stored name. */
function translatedDefaultName(id: string | undefined, storedName: string): string | undefined {
  if (id === undefined || STORED_DEFAULT_NAMES.get(id) !== storedName) return undefined
  const names: Readonly<Record<string, string | undefined>> = messages().templates.builtInNames
  return names[id]
}

/**
 * The name to show for a template. Built-in templates keep their English name in the database
 * (it syncs across devices), so they are translated here; renamed and own templates show as typed.
 */
export function templateDisplayName(template: Pick<Template, 'id' | 'name' | 'isDefault'>): string {
  if (!template.isDefault) return template.name
  return translatedDefaultName(template.id, template.name) ?? template.name
}

/** The name to show for a workout started from a built-in template, which stored the template's English name. */
export function workoutDisplayName(session: Pick<Session, 'name' | 'templateId'>): string {
  return translatedDefaultName(session.templateId, session.name) ?? session.name
}
