import { createDb, newId, type GetStrongDb } from '@/db/db'
import type { Exercise } from '@/db/types'
import { resetLocaleForTests } from '@/i18n/locale-store'
import { setSetting } from '@/settings/settings-repo'
import { WEEKLY_GOAL_KEY, XP_SOURCE } from './load-xp'
import { createXpStore, type XpStore } from './xp-store'

const DAY_MS = 86_400_000
const SETS_PER_WORKOUT = 3

const squat = {
  id: 'squat', name: 'Barbell Squat', group: 'legs', equipment: 'barbell', primaryMuscles: [], secondaryMuscles: [],
  instructions: [], setType: 'weight_reps', isCustom: false, archived: false,
} satisfies Exercise

let db: GetStrongDb
let store: XpStore
let loadInput: ReturnType<typeof vi.fn<typeof XP_SOURCE.loadInput>>

async function addWorkout(id: string, startedAt: number = Date.now()): Promise<void> {
  await db.transaction('rw', [db.sessions, db.sessionExercises, db.sets], async () => {
    await db.sessions.add({ id, name: 'Leg Day', startedAt, endedAt: startedAt + 60_000, comment: '' })
    await db.sessionExercises.add({ id: `${id}-squat`, sessionId: id, exerciseId: squat.id, order: 0, note: '' })
    await db.sets.bulkAdd(
      Array.from({ length: SETS_PER_WORKOUT }, (_, order) => ({
        id: `${id}-set-${order}`, sessionId: id, sessionExerciseId: `${id}-squat`, exerciseId: squat.id, order, done: true, weightKg: 60, reps: 5,
      })),
    )
  })
}

function workoutCount(): number | undefined {
  return store.getData()?.profile.stats.workouts
}

beforeEach(async () => {
  db = createDb(`xp-store-${newId()}`)
  await db.exercises.add(squat)
  loadInput = vi.fn(XP_SOURCE.loadInput)
  store = createXpStore(db, { ...XP_SOURCE, loadInput })
})

afterEach(async () => {
  store.dispose()
  resetLocaleForTests()
  vi.restoreAllMocks()
  await db.delete()
})

describe('createXpStore', () => {
  it('should read the database once however many screens listen', async () => {
    await addWorkout('w1')
    const listeners = [vi.fn(), vi.fn(), vi.fn()]
    listeners.forEach((listener) => store.subscribe(listener))
    await vi.waitFor(() => expect(workoutCount()).toBe(1))
    expect(loadInput).toHaveBeenCalledTimes(1)
    listeners.forEach((listener) => expect(listener).toHaveBeenCalledTimes(1))
  })

  it('should hand the loaded data to a screen that opens later without reading again', async () => {
    await addWorkout('w1')
    const unsubscribe = store.subscribe(() => undefined)
    await vi.waitFor(() => expect(workoutCount()).toBe(1))
    const loaded = store.getData()
    unsubscribe()
    store.subscribe(() => undefined)
    expect(store.getData()).toBe(loaded)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(loadInput).toHaveBeenCalledTimes(1)
  })

  it('should read again and tell its listeners when a workout is added', async () => {
    const listener = vi.fn()
    store.subscribe(listener)
    await vi.waitFor(() => expect(workoutCount()).toBe(0))
    await addWorkout('w1')
    await vi.waitFor(() => expect(workoutCount()).toBe(1))
    expect(listener).toHaveBeenCalledTimes(2)
    expect(store.getData()?.workouts.map((workout) => workout.session.id)).toEqual(['w1'])
  })

  it('should read again when a set changes', async () => {
    await addWorkout('w1')
    store.subscribe(() => undefined)
    await vi.waitFor(() => expect(store.getData()?.profile.stats.volumeKg).toBe(900))
    await db.sets.update('w1-set-0', { weightKg: 100 })
    await vi.waitFor(() => expect(store.getData()?.profile.stats.volumeKg).toBe(1100))
  })

  it('should wait with reading until a screen listens again after writes made while nothing listened', async () => {
    const unsubscribe = store.subscribe(() => undefined)
    await vi.waitFor(() => expect(workoutCount()).toBe(0))
    unsubscribe()
    await addWorkout('w1')
    await addWorkout('w2')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(loadInput).toHaveBeenCalledTimes(1)
    store.subscribe(() => undefined)
    expect(workoutCount()).toBe(0)
    await vi.waitFor(() => expect(workoutCount()).toBe(2))
    expect(loadInput).toHaveBeenCalledTimes(2)
  })

  it('should pick up a new weekly goal without reading the workouts again', async () => {
    await addWorkout('w1')
    store.subscribe(() => undefined)
    await vi.waitFor(() => expect(store.getData()?.profile.weeklyGoal).toBe(3))
    await setSetting(db, WEEKLY_GOAL_KEY, 5)
    await vi.waitFor(() => expect(store.getData()?.profile.weeklyGoal).toBe(5))
    expect(loadInput).toHaveBeenCalledTimes(1)
  })

  it('should keep the data as it is when another setting or an unrelated table changes', async () => {
    await addWorkout('w1')
    const listener = vi.fn()
    store.subscribe(listener)
    await vi.waitFor(() => expect(workoutCount()).toBe(1))
    const loaded = store.getData()
    await setSetting(db, 'activeRest', { endsAt: 1 })
    await db.stickyNotes.put({ exerciseId: squat.id, text: 'Brace', updatedAt: 1 })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(store.getData()).toBe(loaded)
    expect(loadInput).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should ignore writes to another database', async () => {
    const other = createDb(`xp-store-other-${newId()}`)
    store.subscribe(() => undefined)
    await vi.waitFor(() => expect(workoutCount()).toBe(0))
    await other.sessions.add({ id: 'elsewhere', name: 'Push', startedAt: 0, endedAt: 1, comment: '' })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(loadInput).toHaveBeenCalledTimes(1)
    await other.delete()
  })

  it('should count this week again when the date has moved on, without reading, and tell the other screens', async () => {
    await addWorkout('w1')
    const listener = vi.fn()
    store.subscribe(listener)
    await vi.waitFor(() => expect(store.getData()?.profile.thisWeekWorkouts).toBe(1))
    const aWeekLater = Date.now() + 8 * DAY_MS
    vi.spyOn(Date, 'now').mockReturnValue(aWeekLater)
    expect(store.getData()?.profile.thisWeekWorkouts).toBe(0)
    await vi.waitFor(() => expect(listener).toHaveBeenCalledTimes(2))
    expect(loadInput).toHaveBeenCalledTimes(1)
  })

  it('should word the profile in the new language after a language switch, without reading', async () => {
    await addWorkout('w1')
    store.subscribe(() => undefined)
    await vi.waitFor(() => expect(workoutCount()).toBe(1))
    const english = store.getData()?.profile.workouts[0].lines[0].label
    resetLocaleForTests('nb')
    const norwegian = store.getData()?.profile.workouts[0].lines[0].label
    expect(norwegian).toBeDefined()
    expect(norwegian).not.toBe(english)
    expect(loadInput).toHaveBeenCalledTimes(1)
  })

  it('should start from nothing after a reset and throw away a read that was under way', async () => {
    await addWorkout('w1')
    store.subscribe(() => undefined)
    store.reset()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(store.getData()).toBeUndefined()
    store.subscribe(() => undefined)
    await vi.waitFor(() => expect(workoutCount()).toBe(1))
  })
})
