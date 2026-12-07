import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { createDb, type GetStrongDb } from '@/db/db'
import { seedIfEmpty } from '@/db/seed'
import type { Exercise } from '@/db/types'
import { getExercise, listEquipment, searchExercises } from './exercise-repo'

let db: GetStrongDb
let counter = 0

function makeExercise(overrides: Partial<Exercise>): Exercise {
  return {
    id: overrides.name ?? 'id',
    name: 'Exercise',
    group: 'chest',
    equipment: 'barbell',
    primaryMuscles: [],
    secondaryMuscles: [],
    instructions: [],
    setType: 'weight_reps',
    isCustom: false,
    archived: false,
    ...overrides,
  }
}

beforeEach(() => {
  counter += 1
  db = createDb(`exercise-repo-${counter}`)
})

afterEach(async () => {
  await db.delete()
})

describe('searchExercises', () => {
  test('finds Lat Pulldown from "lat pull"', async () => {
    await seedIfEmpty(db)
    const names = (await searchExercises(db, 'lat pull')).map((exercise) => exercise.name)
    expect(names).toContain('Wide-Grip Lat Pulldown')
  })

  test('filters by group and equipment and hides archived', async () => {
    await db.exercises.bulkAdd([
      makeExercise({ name: 'Bench Press', group: 'chest', equipment: 'barbell' }),
      makeExercise({ name: 'Dumbbell Fly', group: 'chest', equipment: 'dumbbell' }),
      makeExercise({ name: 'Squat', group: 'legs', equipment: 'barbell' }),
      makeExercise({ name: 'Old Press', group: 'chest', equipment: 'barbell', archived: true }),
    ])
    const names = async (filters: Parameters<typeof searchExercises>[2]) =>
      (await searchExercises(db, '', filters)).map((exercise) => exercise.name)
    expect(await names({ group: 'chest' })).toEqual(['Bench Press', 'Dumbbell Fly'])
    expect(await names({ equipment: 'barbell' })).toEqual(['Bench Press', 'Squat'])
    expect(await names({ group: 'chest', equipment: 'dumbbell' })).toEqual(['Dumbbell Fly'])
  })

  test('requires every word, ignores case and sorts by name', async () => {
    await db.exercises.bulkAdd([
      makeExercise({ name: 'Incline Bench Press' }),
      makeExercise({ name: 'Bench Press' }),
      makeExercise({ name: 'Squat' }),
    ])
    const names = (await searchExercises(db, '  PRESS bench ')).map((exercise) => exercise.name)
    expect(names).toEqual(['Bench Press', 'Incline Bench Press'])
  })
})

describe('listEquipment', () => {
  test('returns distinct sorted equipment of non-archived exercises', async () => {
    await db.exercises.bulkAdd([
      makeExercise({ name: 'A', equipment: 'cable' }),
      makeExercise({ name: 'B', equipment: 'barbell' }),
      makeExercise({ name: 'C', equipment: 'cable' }),
      makeExercise({ name: 'D', equipment: 'kettlebell', archived: true }),
    ])
    expect(await listEquipment(db)).toEqual(['barbell', 'cable'])
  })
})

describe('getExercise', () => {
  test('returns archived exercises too', async () => {
    await db.exercises.add(makeExercise({ name: 'Old', archived: true }))
    expect((await getExercise(db, 'Old'))?.name).toBe('Old')
    expect(await getExercise(db, 'missing')).toBeUndefined()
  })
})
