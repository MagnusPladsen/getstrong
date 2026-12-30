import type { Session, Template } from '@/db/types'

/** When each template last started a workout. */
function lastUsedByTemplate(sessions: Session[]): Map<string, number> {
  const lastUsed = new Map<string, number>()
  for (const session of sessions) {
    if (session.templateId) lastUsed.set(session.templateId, Math.max(lastUsed.get(session.templateId) ?? 0, session.startedAt))
  }
  return lastUsed
}

/**
 * Templates in the order the start chooser lists them: the person's own first, then the built-in ones,
 * each group with the most recently used on top. Templates never used keep their usual order below those.
 */
export function orderStartTemplates(templates: Template[], sessions: Session[]): Template[] {
  const lastUsed = lastUsedByTemplate(sessions)
  const byLastUse = (first: Template, second: Template) => (lastUsed.get(second.id) ?? 0) - (lastUsed.get(first.id) ?? 0)
  const active = templates.filter((template) => !template.archived)
  const own = active.filter((template) => !template.isDefault).sort(byLastUse)
  const builtIn = active.filter((template) => template.isDefault).sort(byLastUse)
  return [...own, ...builtIn]
}
