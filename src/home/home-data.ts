import type { Session, Template } from '@/db/types'

export function greetingFor(date: Date): string {
  const hour = date.getHours()
  if (hour < 5) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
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
