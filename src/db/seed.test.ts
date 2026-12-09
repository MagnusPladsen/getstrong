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
      for (const { name } of template.exercises) expect(names.has(name)).toBe(true)
    }
  })
})

describe('seedIfEmpty', () => {
  test('inserts the seed and default templates once', async () => {
    await seedIfEmpty(db)
    await seedIfEmpty(db)
    expect(await db.exercises.count()).toBe(seed.length)
    const templates = await db.templates.toArray()
    expect(templates.map((template) => template.name).sort()).toEqual(
      DEFAULT_TEMPLATES.map((template) => template.name).sort(),
    )
    expect(templates.every((template) => template.isDefault && !template.archived)).toBe(true)
  })

  test('should start every default template with a 10 minute jog warm-up', async () => {
    await seedIfEmpty(db)
    const templates = await db.templates.toArray()
    expect(templates.map((template) => template.exercises[0])).toEqual(
      templates.map(() => ({ exerciseId: 'Running_Treadmill', sets: 1, warmupSets: 1, durationSec: 600 })),
    )
  })

  test('should resolve template exercise names to seeded ids with a warm-up set', async () => {
    await seedIfEmpty(db)
    const push = await db.templates.where('name').equals('Push Day (Experienced)').first()
    const bench = await db.exercises.where('name').equals('Barbell Bench Press').first()
    expect(push?.exercises[2]).toEqual({ exerciseId: bench?.id, sets: 4, warmupSets: 1 })
  })

  test('should give default templates the same ids on every device', async () => {
    const otherDevice = createDb(`seed-other-${counter}`)
    await seedIfEmpty(db)
    await seedIfEmpty(otherDevice)
    const ids = async (target: GetStrongDb) => (await target.templates.toArray()).map((template) => template.id).sort()
    expect(await ids(otherDevice)).toEqual(await ids(db))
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
