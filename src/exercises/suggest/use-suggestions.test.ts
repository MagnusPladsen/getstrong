import { createDb, type GetStrongDb } from '@/db/db'
import type { Exercise } from '@/db/types'
import seed from '@/exercises/exercise-seed.json'
import { FAVORITES_SETTING } from '@/exercises/favorites-repo'
import { describeExercise } from './describe'
import { loadSuggestions, readGuidedFit } from './use-suggestions'

describe('the stored Start with help answers', () => {
  test('should read the level and the kit', () => {
    expect(readGuidedFit({ level: 'intermediate', minutes: 45, equipment: ['dumbbells', 'bench'] })).toEqual({ level: 2, kit: new Set(['dumbbells', 'bench']) })
  })

  test('should read a gym as no limit on kit', () => {
    expect(readGuidedFit({ level: 'beginner', equipment: ['gym'] })).toEqual({ level: 1 })
    expect(readGuidedFit({ level: 'advanced', equipment: 'gym' })).toEqual({ level: 3 })
  })

  test('should read an empty list as bodyweight only', () => {
    expect(readGuidedFit({ level: 'beginner', equipment: [] })).toEqual({ level: 1, kit: new Set() })
  })

  test('should read the single choice older versions stored', () => {
    expect(readGuidedFit({ level: 'beginner', equipment: 'dumbbells' })).toEqual({ level: 1, kit: new Set(['dumbbells', 'bench']) })
    expect(readGuidedFit({ equipment: 'bodyweight' })).toEqual({ kit: new Set() })
  })

  test.each([undefined, null, 'gym', 42, { level: 'expert', equipment: 7 }])('should read %j as no limits', (stored) => {
    expect(readGuidedFit(stored)).toEqual({})
  })
})

describe('loading suggestions', () => {
  let db: GetStrongDb
  let dbCount = 0

  beforeEach(async () => {
    db = createDb(`use-suggestions-${dbCount++}`)
    await db.exercises.bulkAdd(seed as Exercise[])
  })

  async function addWorkout(id: string, startedAt: number, exerciseIds: string[]) {
    await db.sessions.add({ id, name: 'Push', startedAt, endedAt: startedAt + 1, comment: '' })
    await db.sessionExercises.bulkAdd(exerciseIds.map((exerciseId, order) => ({ id: `${id}-${order}`, sessionId: id, exerciseId, order, note: '' })))
  }

  test('should suggest from the finished workouts in the database', async () => {
    await addWorkout('a', 100, ['Dumbbell_Bench_Press', 'Front_Dumbbell_Raise'])
    await addWorkout('b', 200, ['Dumbbell_Bench_Press', 'Front_Dumbbell_Raise'])
    const found = await loadSuggestions(db, { kind: 'workout', exerciseIds: ['Dumbbell_Bench_Press'] })
    expect(found[0]).toMatchObject({ exercise: { id: 'Front_Dumbbell_Raise' }, reason: { key: 'usuallyAfter', name: 'Dumbbell Bench Press' } })
  })

  test('should respect the stored level and kit', async () => {
    await db.settings.put({ key: 'guidedStart', value: { level: 'beginner', minutes: 30, equipment: [] } })
    const found = await loadSuggestions(db, { kind: 'workout', exerciseIds: [] })
    expect(found.flatMap((suggestion) => describeExercise(suggestion.exercise).needs)).toEqual([])
  })

  test('should use favourites', async () => {
    await db.settings.put({ key: FAVORITES_SETTING, value: ['Machine_Shoulder_Military_Press'] })
    const found = await loadSuggestions(db, { kind: 'workout', exerciseIds: ['Machine_Bench_Press'] })
    expect(found[0].exercise.id).toBe('Machine_Shoulder_Military_Press')
  })

  test('should offer alternatives when replacing', async () => {
    const found = await loadSuggestions(db, { kind: 'replace', replaceExerciseId: 'Barbell_Squat', exerciseIds: ['Barbell_Squat'] })
    expect(found.map((suggestion) => describeExercise(suggestion.exercise).area)).toEqual(found.map(() => 'legs'))
  })

  test('should ignore a generic workout name', async () => {
    await addWorkout('a', 100, ['Leg_Press', 'Plank'])
    const found = await loadSuggestions(db, { kind: 'workout', exerciseIds: [], name: 'Workout' })
    expect(found.some((suggestion) => suggestion.reason.key === 'lastTime')).toBe(false)
  })
})
