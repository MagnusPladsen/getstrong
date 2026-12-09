import type { Session, Template } from '@/db/types'

const BUILT_IN_ON_START = 3

/** The person's own templates, then the built-in ones they start most (or the first few before any are used). */
export function pickStartTemplates(templates: Template[], sessions: Session[]): Template[] {
  const uses = new Map<string, number>()
  for (const session of sessions) if (session.templateId) uses.set(session.templateId, (uses.get(session.templateId) ?? 0) + 1)
  const own = templates.filter((template) => !template.isDefault)
  const builtIn = templates
    .filter((template) => template.isDefault)
    .map((template, index) => ({ template, index, uses: uses.get(template.id) ?? 0 }))
    .sort((first, second) => second.uses - first.uses || first.index - second.index)
    .slice(0, BUILT_IN_ON_START)
    .map((entry) => entry.template)
  return [...own, ...builtIn]
}
