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

/**
 * The few templates the Workout page lists: the person's own, most recently used first, then built-in ones to
 * fill the list. Among the built-in ones, those the person has used come first, then the popular ones.
 */
export function pickStartTemplates(templates: Template[], sessions: Session[], popularIds: ReadonlySet<string>, limit: number): Template[] {
  const lastUsed = lastUsedByTemplate(sessions)
  const ordered = orderStartTemplates(templates, sessions)
  const own = ordered.filter((template) => !template.isDefault)
  const builtIn = ordered.filter((template) => template.isDefault)
  const usedBuiltIn = builtIn.filter((template) => lastUsed.has(template.id))
  const neverUsed = builtIn.filter((template) => !lastUsed.has(template.id))
  const popular = neverUsed.filter((template) => popularIds.has(template.id))
  const rest = neverUsed.filter((template) => !popularIds.has(template.id))
  return [...own, ...usedBuiltIn, ...popular, ...rest].slice(0, limit)
}
