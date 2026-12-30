import { createDb, type GetStrongDb } from '@/db/db'
import type { Exercise } from '@/db/types'
import { archiveExercise } from '@/exercises/exercise-repo'
import { toggleFavorite } from '@/exercises/favorites-repo'
import { finishSession, startSession, toggleSetDone } from '@/session/session-repo'
import { loadGuidedData, suggestArea } from './guided-data'
import { DEFAULT_GUIDED_FIT, loadGuidedFit, saveGuidedFit } from './guided-settings'

const DAY_MS = 86_400_000
const NOW = Date.UTC(2026, 11, 30, 12)

function exercise(id: string, primaryMuscle: Exercise['primaryMuscles'][number], group: Exercise['group']): Exercise {
  return { id, name: id, group, equipment: 'machine', primaryMuscles: [primaryMuscle], secondaryMuscles: [], instructions: [], setType: 'weight_reps', isCustom: false, archived: false }
}

let db: GetStrongDb
let dbCount = 0

beforeEach(async () => {
  db = createDb(`guided-data-${dbCount++}`)
  await db.exercises.bulkAdd([exercise('Leg_Press', 'quadriceps', 'legs'), exercise('Machine_Bench_Press', 'chest', 'chest'), exercise('Seated_Cable_Rows', 'middle_back', 'back')])
})

async function finishedWorkout(exerciseId: string, daysAgo: number) {
  const startedAt = NOW - daysAgo * DAY_MS
  const session = await startSession(db, { plan: { name: 'Test', entries: [{ exerciseId, sets: 1 }] }, now: startedAt })
  for (const set of await db.sets.where('sessionId').equals(session.id).toArray()) await toggleSetDone(db, set.id)
  await finishSession(db, session.id, startedAt + 30 * 60_000)
}

describe('suggestArea', () => {
  it('should suggest nothing before the first finished workout', () => {
    expect(suggestArea(new Map(), 0, NOW)).toBeUndefined()
  })

  it('should point at the area left alone the longest', () => {
    const lastTrained = new Map([['lower', NOW - 6 * DAY_MS], ['push', NOW - 2 * DAY_MS], ['pull', NOW - 4 * DAY_MS]] as const)
    expect(suggestArea(lastTrained, 5, NOW)).toEqual({ area: 'lower', days: 6 })
  })

  it('should stay quiet when everything was trained in the last few days', () => {
    const lastTrained = new Map([['lower', NOW - 3 * DAY_MS], ['push', NOW - 2 * DAY_MS], ['pull', NOW - 1 * DAY_MS]] as const)
    expect(suggestArea(lastTrained, 5, NOW)).toBeUndefined()
  })

  it('should point at an area never trained once there is some history', () => {
    const lastTrained = new Map([['push', NOW - 9 * DAY_MS], ['pull', NOW - 1 * DAY_MS]] as const)
    expect(suggestArea(lastTrained, 3, NOW)).toEqual({ area: 'lower' })
    expect(suggestArea(lastTrained, 2, NOW)).toEqual({ area: 'push', days: 9 })
  })
})

describe('loadGuidedData', () => {
  it('should count the finished workouts each exercise was done in', async () => {
    await finishedWorkout('Leg_Press', 9)
    await finishedWorkout('Leg_Press', 6)
    await finishedWorkout('Machine_Bench_Press', 1)
    const data = await loadGuidedData(db, NOW)
    expect([...data.doneCounts].sort()).toEqual([['Leg_Press', 2], ['Machine_Bench_Press', 1]])
  })

  it('should suggest legs when they were last trained 6 days ago', async () => {
    await finishedWorkout('Leg_Press', 6)
    await finishedWorkout('Machine_Bench_Press', 1)
    await finishedWorkout('Seated_Cable_Rows', 2)
    expect((await loadGuidedData(db, NOW)).suggestion).toEqual({ area: 'lower', days: 6 })
  })

  it('should not count a workout that is still open', async () => {
    await startSession(db, { plan: { name: 'Open', entries: [{ exerciseId: 'Leg_Press', sets: 1 }] }, now: NOW })
    const data = await loadGuidedData(db, NOW)
    expect([data.doneCounts.size, data.suggestion]).toEqual([0, undefined])
  })

  it('should leave archived exercises out and read the starred ones', async () => {
    await db.exercises.update('Leg_Press', { isCustom: true })
    await archiveExercise(db, 'Leg_Press')
    await toggleFavorite(db, 'Machine_Bench_Press')
    const data = await loadGuidedData(db, NOW)
    expect(data.exercises.map((entry) => entry.id).sort()).toEqual(['Machine_Bench_Press', 'Seated_Cable_Rows'])
    expect([...data.favoriteIds]).toEqual(['Machine_Bench_Press'])
  })
})

describe('guided fit', () => {
  it('should start a first-time person as a beginner with 45 minutes in a gym', async () => {
    expect(await loadGuidedFit(db)).toEqual({ level: 'beginner', minutes: 45, equipment: ['gym'] })
    expect(DEFAULT_GUIDED_FIT.level).toBe('beginner')
  })

  it('should remember the last choices', async () => {
    await saveGuidedFit(db, { level: 'advanced', minutes: 60, equipment: ['dumbbells'] })
    expect(await loadGuidedFit(db)).toEqual({ level: 'advanced', minutes: 60, equipment: ['dumbbells'] })
  })

  it('should fall back per field when a stored value is not one of the options', async () => {
    await db.settings.put({ key: 'guidedStart', value: { level: 'expert', minutes: 60, equipment: 7 } })
    expect(await loadGuidedFit(db)).toEqual({ level: 'beginner', minutes: 60, equipment: ['gym'] })
  })
})
