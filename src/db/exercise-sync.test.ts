import seed from '@/exercises/exercise-seed.json'
import { createDb, newId, type GetStrongDb } from './db'
import { DEFAULT_TEMPLATES } from '@/exercises/default-templates'
import { EXERCISE_MERGES, EXERCISE_SEED_VERSION, SEED_VERSION_SETTING, syncBuiltInExercises } from './exercise-sync'
import type { Exercise, SetEntry } from './types'

let db: GetStrongDb

function makeExercise(id: string, name: string): Exercise {
  return {
    id,
    name,
    group: 'legs',
    equipment: 'barbell',
    primaryMuscles: [],
    secondaryMuscles: [],
    instructions: [],
    setType: 'weight_reps',
    isCustom: false,
    archived: false,
  }
}

function makeSet(exerciseId: string): SetEntry {
  return { id: newId(), sessionId: 's1', sessionExerciseId: 'se1', exerciseId, order: 0, done: true, weightKg: 100, reps: 5 }
}

beforeEach(async () => {
  db = createDb(`sync-${newId()}`)
  await db.exercises.bulkAdd([
    makeExercise('Barbell_Full_Squat', 'Barbell Full Squat'),
    makeExercise('Barbell_Squat', 'Barbell Squat'),
    makeExercise('Barbell_Bench_Press_-_Medium_Grip', 'Barbell Bench Press - Medium Grip'),
  ])
})

afterEach(() => db.delete())

describe('EXERCISE_MERGES', () => {
  it('should only point at exercises that stay in the seed', () => {
    const seedIds = new Set(seed.map((exercise) => exercise.id))
    expect(Object.values(EXERCISE_MERGES).filter((id) => !seedIds.has(id))).toEqual([])
  })

  it('should only merge away exercises that left the seed', () => {
    const seedIds = new Set(seed.map((exercise) => exercise.id))
    expect(Object.keys(EXERCISE_MERGES).filter((id) => seedIds.has(id))).toEqual([])
  })
})

describe('syncBuiltInExercises', () => {
  it('should add the newer built-in exercises for a person who already has the older ones', async () => {
    await db.settings.put({ key: SEED_VERSION_SETTING, value: EXERCISE_SEED_VERSION - 1 })
    await syncBuiltInExercises(db)
    const added = await db.exercises.bulkGet(['gs_Glute_Bridge', 'gs_Knee_Push_Up', 'gs_Superman_Pull', 'gs_Band_Row', 'gs_Dead_Hang', 'gs_Band_Chest_Press', 'gs_Prone_T_Raise'])
    expect(added.map((exercise) => exercise?.name)).toEqual(['Glute Bridge', 'Knee Push-Up', 'Superman Pull', 'Band Row', 'Dead Hang', 'Band Chest Press', 'Prone T Raise'])
    expect(added.every((exercise) => exercise?.isCustom === false)).toBe(true)
    expect((await db.settings.get(SEED_VERSION_SETTING))?.value).toBe(EXERCISE_SEED_VERSION)
  })

  it('should move logged sets from a merged exercise to the kept one', async () => {
    await db.sets.add(makeSet('Barbell_Full_Squat'))
    await syncBuiltInExercises(db)
    expect((await db.sets.toArray()).map((set) => set.exerciseId)).toEqual(['Barbell_Squat'])
  })

  it('should remap workout rows, templates and favourites', async () => {
    await db.sessionExercises.add({ id: 'se1', sessionId: 's1', exerciseId: 'Barbell_Full_Squat', order: 0, note: '' })
    await db.templates.add({
      id: 't1',
      name: 'Legs',
      isDefault: false,
      archived: false,
      exercises: [{ exerciseId: 'Barbell_Full_Squat', sets: 3 }],
      updatedAt: 0,
    })
    await db.settings.put({ key: 'favoriteExerciseIds', value: ['Barbell_Full_Squat', 'Barbell_Squat'] })

    await syncBuiltInExercises(db)

    expect({
      row: (await db.sessionExercises.get('se1'))?.exerciseId,
      template: (await db.templates.get('t1'))?.exercises[0].exerciseId,
      favourites: (await db.settings.get('favoriteExerciseIds'))?.value,
    }).toEqual({ row: 'Barbell_Squat', template: 'Barbell_Squat', favourites: ['Barbell_Squat'] })
  })

  it('should keep both sticky notes when both exercises had one', async () => {
    await db.stickyNotes.bulkAdd([
      { exerciseId: 'Barbell_Full_Squat', text: 'Wide stance', updatedAt: 2 },
      { exerciseId: 'Barbell_Squat', text: 'Belt on', updatedAt: 1 },
    ])
    await syncBuiltInExercises(db)
    expect(await db.stickyNotes.toArray()).toEqual([
      { exerciseId: 'Barbell_Squat', text: 'Belt on\n\nWide stance', updatedAt: 2 },
    ])
  })

  it('should replace built-ins with the current seed and drop merged ones', async () => {
    await syncBuiltInExercises(db)
    const exercises = await db.exercises.toArray()
    expect({
      count: exercises.length,
      hasMerged: exercises.some((exercise) => exercise.id === 'Barbell_Full_Squat'),
      benchName: (await db.exercises.get('Barbell_Bench_Press_-_Medium_Grip'))?.name,
    }).toEqual({ count: seed.length, hasMerged: false, benchName: 'Barbell Bench Press' })
  })

  it('should keep custom exercises', async () => {
    await db.exercises.add({ ...makeExercise('custom-1', 'Sled Push'), isCustom: true })
    await syncBuiltInExercises(db)
    expect(await db.exercises.get('custom-1')).toMatchObject({ name: 'Sled Push' })
  })

  it('should do nothing once the seed version is current', async () => {
    await db.settings.put({ key: SEED_VERSION_SETTING, value: EXERCISE_SEED_VERSION })
    await syncBuiltInExercises(db)
    expect(await db.exercises.get('Barbell_Full_Squat')).toBeDefined()
  })
})

describe('default templates', () => {
  function legacyPushDay(sets: number) {
    return {
      id: 'legacy-push',
      name: 'Push Day',
      isDefault: true,
      archived: false,
      exercises: ['Barbell_Bench_Press_-_Medium_Grip', 'Standing_Military_Press', 'Triceps_Pushdown'].map(
        (exerciseId) => ({ exerciseId, sets }),
      ),
      updatedAt: 0,
    }
  }

  it('should archive an unchanged old default and add the new ones', async () => {
    await db.templates.add(legacyPushDay(3))
    await syncBuiltInExercises(db)
    const active = (await db.templates.toArray()).filter((template) => !template.archived)
    expect(active.map((template) => template.name).sort()).toEqual(DEFAULT_TEMPLATES.map((template) => template.name).sort())
  })

  it('should keep an old default the user changed', async () => {
    await db.templates.add(legacyPushDay(5))
    await syncBuiltInExercises(db)
    expect((await db.templates.get('legacy-push'))?.archived).toBe(false)
  })
})
