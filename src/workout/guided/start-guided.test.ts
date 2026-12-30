import { createDb, type GetStrongDb } from '@/db/db'
import type { Exercise } from '@/db/types'
import seed from '@/exercises/exercise-seed.json'
import { getExerciseRests, setExerciseRest } from '@/rest-timer/rest-options'
import { finishSession, toggleSetDone, updateSet } from '@/session/session-repo'
import { generatePlan } from './generator'
import { savePlanAsTemplate, startGuidedWorkout, toPlanEntry } from './start-guided'

const library = seed as Exercise[]
const plan = generatePlan({ targets: ['legs', 'core'], level: 'intermediate', minutes: 45, equipment: ['gym'], exercises: library, seed: 1 })

let db: GetStrongDb
let dbCount = 0

beforeEach(async () => {
  db = createDb(`start-guided-${dbCount++}`)
  await db.exercises.bulkAdd(library)
})

async function setsOf(sessionId: string, exerciseId: string) {
  const sets = await db.sets.where('sessionId').equals(sessionId).toArray()
  return sets.filter((set) => set.exerciseId === exerciseId).sort((first, second) => first.order - second.order)
}

describe('toPlanEntry', () => {
  it('should count warm-up sets as sets, the way templates do', () => {
    expect(toPlanEntry({ exerciseId: 'Barbell_Squat', target: 'legs', kind: 'compound', sets: 3, warmupSets: 1, repsLow: 6, repsHigh: 8, restSec: 150 })).toEqual({ exerciseId: 'Barbell_Squat', sets: 4, warmupSets: 1, reps: 6, repsTo: 8 })
  })
})

describe('startGuidedWorkout', () => {
  it('should start a workout with the planned exercises in order and the plan name', async () => {
    const session = await startGuidedWorkout(db, 'Legs and core', plan.items)
    const rows = await db.sessionExercises.where('sessionId').equals(session.id).sortBy('order')
    expect(session.name).toBe('Legs and core')
    expect(session.templateId).toBeUndefined()
    expect(rows.map((row) => row.exerciseId)).toEqual(plan.items.map((item) => item.exerciseId))
  })

  it('should fill the suggested reps into the working sets of an exercise that is new to the person', async () => {
    const session = await startGuidedWorkout(db, 'Legs and core', plan.items)
    const first = plan.items[0]
    const sets = await setsOf(session.id, first.exerciseId)
    expect(sets.map((set) => [set.kind, set.reps, set.weightKg])).toEqual([['warmup', undefined, undefined], ...Array.from({ length: first.sets }, () => [undefined, first.repsLow, undefined])])
  })

  it('should fill in last time’s weight and reps instead when the exercise was done before', async () => {
    const earlier = await startGuidedWorkout(db, 'Earlier', plan.items, Date.now() - 86_400_000)
    for (const set of await setsOf(earlier.id, plan.items[1].exerciseId)) {
      await updateSet(db, set.id, { weightKg: 80, reps: 9 })
      await toggleSetDone(db, set.id)
    }
    await finishSession(db, earlier.id)
    const session = await startGuidedWorkout(db, 'Legs and core', plan.items)
    const sets = await setsOf(session.id, plan.items[1].exerciseId)
    expect(sets.map((set) => [set.weightKg, set.reps])).toEqual(Array.from({ length: plan.items[1].sets }, () => [80, 9]))
  })

  it('should give each exercise its suggested rest, but keep a rest the person chose', async () => {
    await setExerciseRest(db, plan.items[0].exerciseId, 45)
    await startGuidedWorkout(db, 'Legs and core', plan.items)
    const rests = await getExerciseRests(db)
    expect(rests.get(plan.items[0].exerciseId)).toBe(45)
    expect(rests.get(plan.items[1].exerciseId)).toBe(plan.items[1].restSec)
  })

  it('should refuse while another workout is open', async () => {
    await startGuidedWorkout(db, 'First', plan.items)
    await expect(startGuidedWorkout(db, 'Second', plan.items)).rejects.toThrow('A workout is already in progress')
    expect(await db.sessions.count()).toBe(1)
  })
})

describe('savePlanAsTemplate', () => {
  it('should save the plan as one of the person’s own templates', async () => {
    const template = await savePlanAsTemplate(db, 'My leg day', plan.items)
    const stored = await db.templates.get(template.id)
    expect([stored?.name, stored?.isDefault]).toEqual(['My leg day', false])
    expect(stored?.exercises).toEqual(plan.items.map(toPlanEntry))
    expect(stored?.exercises.map((entry) => entry.sets)).toEqual(plan.items.map((item) => item.sets + item.warmupSets))
  })
})

describe('a suggested plan saved as a template', () => {
  it('should keep the suggested reps as the target', async () => {
    const template = await savePlanAsTemplate(db, 'My leg day', plan.items)
    const withReps = plan.items.filter((item) => item.repsLow !== undefined)
    expect(withReps.length).toBeGreaterThan(0)
    for (const item of withReps) {
      const entry = template.exercises.find((candidate) => candidate.exerciseId === item.exerciseId)
      expect([entry?.reps, entry?.repsTo]).toEqual([item.repsLow, item.repsHigh])
    }
  })
})
