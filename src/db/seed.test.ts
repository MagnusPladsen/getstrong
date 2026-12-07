import { beforeEach, describe, expect, test } from 'vitest'
import seed from '@/exercises/exercise-seed.json'
import { DEFAULT_TEMPLATES } from '@/exercises/default-templates'
import { createDb, type GetStrongDb } from './db'
import { seedIfEmpty } from './seed'

let db: GetStrongDb
let counter = 0

beforeEach(() => {
  counter += 1
  db = createDb(`seed-${counter}`)
})

describe('seed data', () => {
  test('contains 140 to 160 exercises with unique ids', () => {
    expect(seed.length).toBeGreaterThanOrEqual(140)
    expect(seed.length).toBeLessThanOrEqual(160)
    expect(new Set(seed.map((exercise) => exercise.id)).size).toBe(seed.length)
  })

  test('default templates only reference seeded exercise names', () => {
    const names = new Set(seed.map((exercise) => exercise.name))
    for (const template of DEFAULT_TEMPLATES) {
      for (const exerciseName of template.exerciseNames) expect(names.has(exerciseName)).toBe(true)
    }
  })
})

describe('seedIfEmpty', () => {
  test('inserts the seed and default templates once', async () => {
    await seedIfEmpty(db)
    await seedIfEmpty(db)
    expect(await db.exercises.count()).toBe(seed.length)
    const templates = await db.templates.toArray()
    expect(templates.map((template) => template.name).sort()).toEqual([
      'Leg Day',
      'Pull Day',
      'Push Day',
    ])
    expect(templates.every((template) => template.isDefault && !template.archived)).toBe(true)
  })

  test('resolves template exercise names to seeded ids with 3 sets each', async () => {
    await seedIfEmpty(db)
    const push = await db.templates.where('name').equals('Push Day').first()
    const bench = await db.exercises.where('name').equals('Barbell Bench Press - Medium Grip').first()
    expect(push?.exercises).toHaveLength(3)
    expect(push?.exercises[0]).toEqual({ exerciseId: bench?.id, sets: 3 })
  })

  test('does nothing when exercises already exist', async () => {
    await db.exercises.add({
      id: 'custom-1',
      name: 'Mine',
      group: 'chest',
      equipment: 'other',
      primaryMuscles: ['chest'],
      secondaryMuscles: [],
      instructions: [],
      setType: 'weight_reps',
      isCustom: true,
      archived: false,
    })
    await seedIfEmpty(db)
    expect(await db.exercises.count()).toBe(1)
    expect(await db.templates.count()).toBe(0)
  })
})
