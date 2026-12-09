import { DEFAULT_TEMPLATES, defaultTemplateId, type DefaultTemplate } from '@/exercises/default-templates'
import type { GetStrongDb } from './db'
import type { Exercise, Template } from './types'

function buildTemplate(definition: DefaultTemplate, idByName: Map<string, string>): Template {
  return {
    id: defaultTemplateId(definition.name),
    name: definition.name,
    isDefault: true,
    archived: false,
    exercises: definition.exercises.map(({ name, ...plan }) => {
      const exerciseId = idByName.get(name)
      if (!exerciseId) throw new Error(`Default template exercise not in seed: ${name}`)
      return { exerciseId, ...plan }
    }),
    updatedAt: Date.now(),
  }
}

export function buildDefaultTemplates(exercises: Exercise[]): Template[] {
  const idByName = new Map(exercises.map((exercise) => [exercise.name, exercise.id]))
  return DEFAULT_TEMPLATES.map((definition) => buildTemplate(definition, idByName))
}

export async function seedIfEmpty(db: GetStrongDb): Promise<void> {
  if ((await db.exercises.count()) > 0) return
  const exercises = (await import('@/exercises/exercise-seed.json')).default as Exercise[]
  await db.transaction('rw', db.exercises, db.templates, async () => {
    if ((await db.exercises.count()) > 0) return
    const templates = buildDefaultTemplates(exercises)
    await db.exercises.bulkAdd(exercises)
    await db.templates.bulkAdd(templates)
  })
}
