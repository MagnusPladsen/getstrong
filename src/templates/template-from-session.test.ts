import { createDb, type GetStrongDb } from '@/db/db'
import type { Exercise, TemplateExercise } from '@/db/types'
import { addExerciseToSession, finishSession, getSessionDetail, startSession, toggleSetDone, updateSet } from '@/session/session-repo'
import { distinctTemplateName, isShortenedPlan, loadSessionTemplateDraft } from './template-from-session'
import { archiveTemplate, createTemplate, createTemplateFromSession, updateTemplate } from './template-repo'

let db: GetStrongDb

function exercise(id: string, name: string): Exercise {
  return {
    id,
    name,
    group: 'chest',
    equipment: 'barbell',
    primaryMuscles: ['chest'],
    secondaryMuscles: [],
    instructions: [],
    setType: 'weight_reps',
    isCustom: false,
    archived: false,
  }
}

async function seedTemplate(name: string, exercises: TemplateExercise[]): Promise<string> {
  const template = await createTemplate(db, name)
  await updateTemplate(db, template.id, { exercises })
  return template.id
}

/** Starts a workout (from a template when given), adds `extra` exercises, ticks every set and finishes it. */
async function finishWorkout(opts: { templateId?: string; extra?: [string, number][]; warmupExerciseId?: string } = {}): Promise<string> {
  const session = await startSession(db, { templateId: opts.templateId, warmupExerciseId: opts.warmupExerciseId })
  for (const [exerciseId, sets] of opts.extra ?? []) await addExerciseToSession(db, session.id, exerciseId, { sets, warmupSets: 0 })
  const detail = await getSessionDetail(db, session.id)
  for (const set of detail.exercises.flatMap((entry) => entry.sets)) {
    await updateSet(db, set.id, { weightKg: 50, reps: 8, durationSec: 60 })
    await toggleSetDone(db, set.id)
  }
  await finishSession(db, session.id)
  return session.id
}

beforeEach(async () => {
  db = createDb(`template-from-session-${crypto.randomUUID()}`)
  await db.exercises.bulkAdd([exercise('bench', 'Bench Press'), exercise('fly', 'Cable Fly'), exercise('treadmill', 'Treadmill')])
})

afterEach(() => {
  db.close()
})

describe('distinctTemplateName', () => {
  it('should keep a name no template uses', () => {
    expect(distinctTemplateName('Push Day', ['pull day'])).toBe('Push Day')
  })

  it('should add the next free number when the name is taken, whatever its case', () => {
    expect(distinctTemplateName('Push Day', ['push day'])).toBe('Push Day 2')
    expect(distinctTemplateName('Push Day', ['push day', 'push day 2'])).toBe('Push Day 3')
  })
})

describe('isShortenedPlan', () => {
  const plan: TemplateExercise[] = [
    { exerciseId: 'bench', sets: 3 },
    { exerciseId: 'row', sets: 3 },
    { exerciseId: 'curl', sets: 2 },
  ]

  test('should count skipped sets and skipped exercises as doing less', () => {
    expect(isShortenedPlan([{ exerciseId: 'bench', sets: 2 }, { exerciseId: 'curl', sets: 2 }], plan)).toBe(true)
    expect(isShortenedPlan([], plan)).toBe(true)
  })

  test('should not count an added exercise, an extra set or another order as doing less', () => {
    expect(isShortenedPlan([...plan, { exerciseId: 'dip', sets: 1 }], plan)).toBe(false)
    expect(isShortenedPlan([{ exerciseId: 'bench', sets: 4 }], plan)).toBe(false)
    expect(isShortenedPlan([{ exerciseId: 'row', sets: 3 }, { exerciseId: 'bench', sets: 3 }], plan)).toBe(false)
  })
})

describe('loadSessionTemplateDraft', () => {
  it('should describe a workout that was not started from a template', async () => {
    const sessionId = await finishWorkout({ extra: [['bench', 3], ['fly', 2]] })
    expect(await loadSessionTemplateDraft(db, sessionId)).toEqual({
      workoutName: 'Workout',
      suggestedName: 'Workout',
      takenNames: [],
      size: { exerciseCount: 2, setCount: 5 },
      exerciseNames: ['Bench Press', 'Cable Fly'],
      source: undefined,
      savedAs: undefined,
    })
  })

  it('should suggest a new name when a template already uses the workout name', async () => {
    await seedTemplate('workout', [])
    const sessionId = await finishWorkout({ extra: [['bench', 1]] })
    expect(await loadSessionTemplateDraft(db, sessionId)).toMatchObject({ suggestedName: 'Workout 2', takenNames: ['workout'] })
  })

  it('should report no change when the workout matches its template', async () => {
    const templateId = await seedTemplate('Push Day', [{ exerciseId: 'bench', sets: 3 }])
    const sessionId = await finishWorkout({ templateId })
    const draft = await loadSessionTemplateDraft(db, sessionId)
    expect(draft?.source).toMatchObject({ name: 'Push Day', hasChanged: false })
  })

  it('should count a warm-up done before the template as a change, so it can be saved into the template', async () => {
    const templateId = await seedTemplate('Push Day', [{ exerciseId: 'bench', sets: 3 }])
    const sessionId = await finishWorkout({ templateId, warmupExerciseId: 'treadmill' })
    const draft = await loadSessionTemplateDraft(db, sessionId)
    expect(draft?.size).toEqual({ exerciseCount: 2, setCount: 4 })
    expect(draft?.source).toMatchObject({ hasChanged: true, workoutSize: { exerciseCount: 2, setCount: 4 } })
  })

  it('should save the warm-up chosen for an empty workout with the template', async () => {
    const sessionId = await finishWorkout({ warmupExerciseId: 'treadmill', extra: [['bench', 3]] })
    const template = await createTemplateFromSession(db, sessionId, 'Chest')
    expect(template.exercises).toEqual([
      { exerciseId: 'treadmill', sets: 1, warmupSets: 1 },
      { exerciseId: 'bench', sets: 3 },
    ])
  })

  it('should report a change when an exercise was added to a workout from a template', async () => {
    const templateId = await seedTemplate('Push Day', [{ exerciseId: 'bench', sets: 3 }])
    const sessionId = await finishWorkout({ templateId, extra: [['fly', 2]] })
    const draft = await loadSessionTemplateDraft(db, sessionId)
    expect(draft?.source).toMatchObject({
      hasChanged: true,
      size: { exerciseCount: 1, setCount: 3 },
      workoutSize: { exerciseCount: 2, setCount: 5 },
    })
  })

  it('should treat a workout as unsaved when its template was archived', async () => {
    const templateId = await seedTemplate('Push Day', [{ exerciseId: 'bench', sets: 3 }])
    const sessionId = await finishWorkout({ templateId })
    await archiveTemplate(db, templateId)
    const draft = await loadSessionTemplateDraft(db, sessionId)
    expect(draft?.source).toBeUndefined()
    expect(draft?.suggestedName).toBe('Push Day')
  })

  it('should point at the template that already plans the same workout', async () => {
    const sessionId = await finishWorkout({ extra: [['bench', 3], ['fly', 2]] })
    await seedTemplate('Other', [{ exerciseId: 'bench', sets: 3 }])
    expect((await loadSessionTemplateDraft(db, sessionId))?.savedAs).toBeUndefined()
    const template = await createTemplateFromSession(db, sessionId, 'Chest')
    expect((await loadSessionTemplateDraft(db, sessionId))?.savedAs?.id).toBe(template.id)
    await archiveTemplate(db, template.id)
    expect((await loadSessionTemplateDraft(db, sessionId))?.savedAs).toBeUndefined()
  })

  it('should count an unchanged workout as saved in the template it came from', async () => {
    const templateId = await seedTemplate('Push Day', [{ exerciseId: 'bench', sets: 3 }])
    await seedTemplate('Push Day copy', [{ exerciseId: 'bench', sets: 3 }])
    const sessionId = await finishWorkout({ templateId })
    expect((await loadSessionTemplateDraft(db, sessionId))?.savedAs?.id).toBe(templateId)
  })

  it('should resolve to nothing for an unknown workout', async () => {
    expect(await loadSessionTemplateDraft(db, 'nope')).toBeUndefined()
  })
})
