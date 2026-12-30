import { createDb, newId, type GetStrongDb } from '@/db/db'
import { forgetExercisePasts, loadExercisePast } from './exercise-past'

let db: GetStrongDb

async function addFinishedWorkout(id: string, startedAt: number, weightKg: number): Promise<void> {
  await db.sessions.add({ id, name: 'Leg Day', startedAt, endedAt: startedAt + 60_000, comment: '' })
  await db.sets.add({ id: `${id}-set`, sessionId: id, sessionExerciseId: `${id}-se`, exerciseId: 'squat', order: 0, done: true, weightKg, reps: 5 })
}

beforeEach(async () => {
  db = createDb(`exercise-past-${newId()}`)
  await addFinishedWorkout('first', 1_000, 60)
})

afterEach(async () => {
  forgetExercisePasts()
  await db.delete()
})

describe('loadExercisePast', () => {
  it('should give last time’s sets and the history of an exercise', async () => {
    const past = await loadExercisePast(db, 'open', 'squat')
    expect(past.previousSets.map((set) => set.weightKg)).toEqual([60])
    expect(past.history).toHaveLength(1)
  })

  it('should read an exercise once while the workout screen is open', async () => {
    const first = loadExercisePast(db, 'open', 'squat')
    await first
    await addFinishedWorkout('second', 2_000, 70)
    expect(loadExercisePast(db, 'open', 'squat')).toBe(first)
  })

  it('should read again after the workout screen has closed', async () => {
    await loadExercisePast(db, 'open', 'squat')
    await addFinishedWorkout('second', 2_000, 70)
    forgetExercisePasts()
    const past = await loadExercisePast(db, 'open', 'squat')
    expect(past.previousSets.map((set) => set.weightKg)).toEqual([70])
    expect(past.history).toHaveLength(2)
  })
})
