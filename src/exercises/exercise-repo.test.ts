import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { createDb, type GetStrongDb } from '@/db/db'
import { seedIfEmpty } from '@/db/seed'
import type { Exercise } from '@/db/types'
import {
  archiveExercise,
  createCustomExercise,
  getExercise,
  listEquipment,
  findExercises,
  searchExercises,
  updateCustomExercise,
} from './exercise-repo'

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
    expect(names).toContain('Lat Pulldown')
  })

  test('should find Pullups when searching with a hyphen', async () => {
    await db.exercises.bulkAdd([makeExercise({ name: 'Pullups' }), makeExercise({ name: 'Assisted Pull-Up (Machine)' })])
    const names = (await searchExercises(db, 'pull-up')).map((exercise) => exercise.name)
    expect(names).toEqual(['Assisted Pull-Up (Machine)', 'Pullups'])
  })

  test('should forgive a small typo when nothing matches exactly', async () => {
    await db.exercises.bulkAdd([makeExercise({ name: 'Barbell Bench Press' }), makeExercise({ name: 'Leg Press' }), makeExercise({ name: 'Squat' })])
    const names = async (query: string) => (await searchExercises(db, query)).map((exercise) => exercise.name)
    expect(await names('bnch pres')).toEqual(['Barbell Bench Press'])
    expect(await names('sqaut')).toEqual(['Squat'])
    expect(await names('zzzz')).toEqual([])
  })

  test('should keep exact matches only when there are some', async () => {
    await db.exercises.bulkAdd([makeExercise({ name: 'Bench Press' }), makeExercise({ name: 'Bent Over Row' })])
    expect((await searchExercises(db, 'bench')).map((exercise) => exercise.name)).toEqual(['Bench Press'])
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

describe('searching by the English name in another language', () => {
  const english = new Map([
    ['bench', 'Barbell Bench Press'],
    ['squat', 'Barbell Squat'],
    ['hack', 'Hack Squat'],
    ['mine', 'Squat'],
  ])

  beforeEach(async () => {
    await db.exercises.bulkAdd([
      makeExercise({ id: 'bench', name: 'Wyciskanie sztangi leżąc' }),
      makeExercise({ id: 'squat', name: 'Przysiad ze sztangą' }),
      makeExercise({ id: 'hack', name: 'Hack squat na maszynie' }),
      makeExercise({ id: 'mine', name: 'Moje ćwiczenie', isCustom: true }),
    ])
  })

  test('should find a lift by its English name', async () => {
    const found = await findExercises(db, 'bench press', {}, english)
    expect(found.exercises.map((exercise) => exercise.id)).toEqual(['bench'])
    expect([...found.englishMatchIds]).toEqual(['bench'])
  })

  test('should forgive an English typo when nothing matches exactly', async () => {
    expect((await searchExercises(db, 'bnech pres', {}, english)).map((exercise) => exercise.id)).toEqual(['bench'])
  })

  test('should put matches on the shown name before matches on the English name', async () => {
    const found = await findExercises(db, 'squat', {}, english)
    expect(found.exercises.map((exercise) => exercise.id)).toEqual(['hack', 'squat'])
    expect([...found.englishMatchIds]).toEqual(['squat'])
  })

  test('should still find by the shown name', async () => {
    const found = await findExercises(db, 'przysiad', {}, english)
    expect(found.exercises.map((exercise) => exercise.id)).toEqual(['squat'])
    expect(found.englishMatchIds.size).toBe(0)
  })

  test('should not give your own exercise an English name', async () => {
    expect((await searchExercises(db, 'squat', {}, english)).map((exercise) => exercise.id)).not.toContain('mine')
  })

  test('should find nothing by English names when none are given', async () => {
    expect(await searchExercises(db, 'bench press')).toEqual([])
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

const customInput = {
  name: 'Sled Push',
  group: 'legs' as const,
  equipment: 'sled',
  primaryMuscles: ['quadriceps' as const],
  secondaryMuscles: ['glutes' as const],
  setType: 'weight_reps' as const,
}

describe('custom exercises', () => {
  test('created exercise is custom and appears in search under its group', async () => {
    const created = await createCustomExercise(db, { ...customInput, name: '  Sled Push  ' })
    expect(created).toMatchObject({ name: 'Sled Push', isCustom: true, archived: false, instructions: [] })
    const found = await searchExercises(db, 'sled', { group: 'legs' })
    expect(found.map((exercise) => exercise.id)).toEqual([created.id])
  })

  test('rejects empty names and case-insensitive duplicates', async () => {
    await createCustomExercise(db, customInput)
    await expect(createCustomExercise(db, { ...customInput, name: '   ' })).rejects.toThrow('Give the exercise a name')
    await expect(createCustomExercise(db, { ...customInput, name: ' sled PUSH ' })).rejects.toThrow(
      'An exercise with this name already exists',
    )
  })

  test('allows reusing the name of an archived exercise', async () => {
    const first = await createCustomExercise(db, customInput)
    await archiveExercise(db, first.id)
    await expect(createCustomExercise(db, customInput)).resolves.toMatchObject({ name: 'Sled Push' })
  })

  test('updates a custom exercise and allows keeping its own name', async () => {
    const created = await createCustomExercise(db, customInput)
    await updateCustomExercise(db, created.id, { name: 'Sled Push', equipment: 'prowler' })
    expect(await getExercise(db, created.id)).toMatchObject({ name: 'Sled Push', equipment: 'prowler' })
  })

  test('should refuse to archive a built-in exercise', async () => {
    await db.exercises.add(makeExercise({ id: 'bench', name: 'Bench Press' }))
    await expect(archiveExercise(db, 'bench')).rejects.toThrow('Only your own exercises can be archived')
  })

  test('update applies name rules and refuses built-in exercises', async () => {
    const created = await createCustomExercise(db, customInput)
    await createCustomExercise(db, { ...customInput, name: 'Sled Pull' })
    await expect(updateCustomExercise(db, created.id, { name: 'sled pull' })).rejects.toThrow(
      'An exercise with this name already exists',
    )
    await expect(updateCustomExercise(db, created.id, { name: ' ' })).rejects.toThrow('Give the exercise a name')
    await db.exercises.add(makeExercise({ id: 'bench', name: 'Bench Press' }))
    await expect(updateCustomExercise(db, 'bench', { equipment: 'x' })).rejects.toThrow(
      'Only your own exercises can be edited',
    )
  })

  test('archiving hides an exercise from search but keeps it for finished sessions', async () => {
    const created = await createCustomExercise(db, customInput)
    await db.sessions.add({ id: 's1', name: 'Legs', startedAt: 1, endedAt: 2, comment: '' })
    await db.sessionExercises.add({ id: 'se1', sessionId: 's1', exerciseId: created.id, order: 0, note: '' })
    await db.sets.add({
      id: 'set1',
      sessionId: 's1',
      sessionExerciseId: 'se1',
      exerciseId: created.id,
      order: 0,
      weightKg: 100,
      reps: 5,
      done: true,
    })
    await archiveExercise(db, created.id)
    await archiveExercise(db, created.id)
    expect(await searchExercises(db, 'sled')).toEqual([])
    expect((await getExercise(db, created.id))?.name).toBe('Sled Push')
  })
})

describe('set type lock', () => {
  it('should refuse a new set type once the exercise has logged sets', async () => {
    const exercise = await createCustomExercise(db, {
      name: 'Sled Push',
      group: 'legs',
      equipment: 'other',
      setType: 'weight_reps',
      primaryMuscles: [],
      secondaryMuscles: [],
    })
    await db.sets.add({ id: 's1', sessionId: 'x', sessionExerciseId: 'y', exerciseId: exercise.id, order: 0, done: true })
    await expect(updateCustomExercise(db, exercise.id, { setType: 'time' })).rejects.toThrow("can’t change")
  })
})
