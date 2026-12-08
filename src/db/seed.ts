import { DEFAULT_TEMPLATES, type DefaultTemplate } from '@/exercises/default-templates'
import { newId, type GetStrongDb } from './db'
import type { Exercise, Template } from './types'

function buildTemplate(definition: DefaultTemplate, idByName: Map<string, string>): Template {
  return {
    id: newId(),
    name: definition.name,
    isDefault: true,
    archived: false,
    exercises: definition.exerciseNames.map((exerciseName) => {
      const exerciseId = idByName.get(exerciseName)
      if (!exerciseId) throw new Error(`Default template exercise not in seed: ${exerciseName}`)
      return { exerciseId, sets: definition.sets }
    }),
    updatedAt: Date.now(),
  }
}

export async function seedIfEmpty(db: GetStrongDb): Promise<void> {
  if ((await db.exercises.count()) > 0) return
  const exercises = (await import('@/exercises/exercise-seed.json')).default as Exercise[]
  await db.transaction('rw', db.exercises, db.templates, async () => {
    if ((await db.exercises.count()) > 0) return
    const idByName = new Map(exercises.map((exercise) => [exercise.name, exercise.id]))
    const templates = DEFAULT_TEMPLATES.map((definition) => buildTemplate(definition, idByName))
    await db.exercises.bulkAdd(exercises)
    await db.templates.bulkAdd(templates)
  })
}
