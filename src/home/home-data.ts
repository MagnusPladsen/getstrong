import type { Session, Template } from '@/db/types'
import { t } from '@/i18n/translate'
import { pickStartTemplates } from './start-templates'

export function greetingFor(date: Date): string {
  const hour = date.getHours()
  if (hour < 5) return t('home.greeting.night')
  if (hour < 12) return t('home.greeting.morning')
  if (hour < 18) return t('home.greeting.afternoon')
  return t('home.greeting.evening')
}

/** Templates from the most recent workouts, newest first, without repeats. */
export function pickRecentTemplates(templates: Template[], sessions: Session[], count: number): Template[] {
  const byId = new Map(templates.filter((template) => !template.archived).map((template) => [template.id, template]))
  const picked: Template[] = []
  for (const session of [...sessions].sort((first, second) => second.startedAt - first.startedAt)) {
    const template = session.templateId ? byId.get(session.templateId) : undefined
    if (template && !picked.includes(template)) picked.push(template)
    if (picked.length === count) break
  }
  return picked
}

/**
 * Template shortcuts for Home: the ones used lately, the one used longest ago first (in a rotation that is the next one),
 * topped up with the usual start suggestions. The latest finished workout's template is left out, since the
 * Last workout card already repeats it.
 */
export function pickQuickTemplates(templates: Template[], sessions: Session[], count: number): Template[] {
  const finished = sessions.filter((session) => session.endedAt !== undefined).sort((first, second) => second.startedAt - first.startedAt)
  const lastTemplateId = finished[0]?.templateId
  const candidates = templates.filter((template) => !template.archived && template.id !== lastTemplateId)
  const recent = pickRecentTemplates(candidates, finished, count).reverse()
  const suggested = pickStartTemplates(candidates, sessions).filter((template) => !recent.includes(template))
  return [...recent, ...suggested].slice(0, count)
}
