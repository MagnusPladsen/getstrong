import { createDb, newId, type GetStrongDb } from '@/db/db'
import type { Exercise, SetEntry, Template } from '@/db/types'
import {
  addExerciseToSession,
  addSet,
  applyTargetWeight,
  countSetsToDrop,
  deleteSession,
  discardSession,
  finishSession,
  getActiveSession,
  getSessionDetail,
  leaveSuperset,
  linkSupersetWithNext,
  listFinishedSessions,
  moveExercise,
  moveSet,
  removeExerciseFromSession,
  removeSet,
  reorderExercise,
  replaceExerciseInSession,
  restoreSet,
  setSetRpe,
  startSession,
  toggleSetDone,
  updateFinishedSession,
  updateSet,
} from './session-repo'

let db: GetStrongDb

const SINGLE_SET = { sets: 1, warmupSets: 0 }

function makeExercise(name: string, overrides: Partial<Exercise> = {}): Exercise {
  return {
    id: newId(),
    name,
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

async function seedTemplate(exercises: Exercise[], overrides: Partial<Template> = {}): Promise<Template> {
  await db.exercises.bulkAdd(exercises)
  const template: Template = {
    id: newId(),
    name: 'Push Day',
    isDefault: false,
    archived: false,
    exercises: exercises.map((exercise, index) => ({ exerciseId: exercise.id, sets: index + 2 })),
    updatedAt: 1,
    ...overrides,
  }
  await db.templates.add(template)
  return template
}

async function orderedSetIds(sessionExerciseId: string): Promise<string[]> {
  const sets = await db.sets.where('sessionExerciseId').equals(sessionExerciseId).sortBy('order')
  expect(sets.map((set) => set.order)).toEqual(sets.map((_, index) => index))
  return sets.map((set) => set.id)
}

beforeEach(() => {
  db = createDb(`session-repo-${crypto.randomUUID()}`)
})

afterEach(() => {
  db.close()
})

test('startSession from a template creates ordered exercises with empty sets', async () => {
  const bench = makeExercise('Bench')
  const fly = makeExercise('Fly')
  const template = await seedTemplate([bench, fly])
  const session = await startSession(db, { templateId: template.id, now: 500 })
  expect(session).toMatchObject({ name: 'Push Day', templateId: template.id, startedAt: 500, comment: '' })
  expect(session.endedAt).toBeUndefined()

  const detail = await getSessionDetail(db, session.id)
  expect(detail.exercises.map((entry) => entry.exercise.id)).toEqual([bench.id, fly.id])
  expect(detail.exercises.map((entry) => entry.sessionExercise.order)).toEqual([0, 1])
  expect(detail.exercises.map((entry) => entry.sets.length)).toEqual([2, 3])
  const firstSet = detail.exercises[0].sets[0]
  expect(firstSet).toMatchObject({ done: false, order: 0, sessionId: session.id, exerciseId: bench.id })
  expect(firstSet.weightKg).toBeUndefined()
  expect(firstSet.reps).toBeUndefined()
  expect(detail.exercises[1].sets.map((set) => set.order)).toEqual([0, 1, 2])
})

test('startSession without a template makes an empty Workout', async () => {
  const session = await startSession(db, {})
  expect(session.name).toBe('Workout')
  expect(session.templateId).toBeUndefined()
  expect(session.startedAt).toBeGreaterThan(0)
  expect((await getSessionDetail(db, session.id)).exercises).toEqual([])
})

test('startSession throws for a missing or archived template', async () => {
  await expect(startSession(db, { templateId: 'missing' })).rejects.toThrow('Template not found')
  const template = await seedTemplate([makeExercise('Bench')], { archived: true })
  await expect(startSession(db, { templateId: template.id })).rejects.toThrow('Template not found')
  expect(await getActiveSession(db)).toBeUndefined()
})

test('startSession skips template entries whose exercise no longer exists', async () => {
  const bench = makeExercise('Bench')
  const template = await seedTemplate([bench])
  await db.templates.update(template.id, {
    exercises: [{ exerciseId: 'gone', sets: 3 }, { exerciseId: bench.id, sets: 1 }],
  })
  const session = await startSession(db, { templateId: template.id })
  const detail = await getSessionDetail(db, session.id)
  expect(detail.exercises).toHaveLength(1)
  expect(detail.exercises[0].sessionExercise.order).toBe(0)
})

test('a second startSession throws, even when started at the same time', async () => {
  await startSession(db, {})
  await expect(startSession(db, {})).rejects.toThrow('A workout is already in progress')
  const results = await Promise.allSettled([startSession(db, {}), startSession(db, {})])
  expect(results.every((result) => result.status === 'rejected')).toBe(true)
  expect(await db.sessions.count()).toBe(1)
})

test('two simultaneous startSession calls create exactly one session', async () => {
  const results = await Promise.allSettled([startSession(db, {}), startSession(db, {})])
  expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
  expect(await db.sessions.count()).toBe(1)
})

test('getActiveSession ignores finished sessions', async () => {
  const session = await startSession(db, {})
  expect((await getActiveSession(db))?.id).toBe(session.id)
  await finishSession(db, session.id)
  expect(await getActiveSession(db)).toBeUndefined()
})

test('should copy exercises, set counts and supersets when repeating a workout', async () => {
  const bench = makeExercise('Bench')
  const fly = makeExercise('Fly')
  const curl = makeExercise('Curl')
  await db.exercises.bulkAdd([bench, fly, curl])
  const earlier = await startSession(db, { now: 1 })
  await db.sessions.update(earlier.id, { name: 'Push Day' })
  await addExerciseToSession(db, earlier.id, bench.id, { sets: 3, warmupSets: 1 })
  const flyRow = await addExerciseToSession(db, earlier.id, fly.id, SINGLE_SET)
  await addExerciseToSession(db, earlier.id, curl.id, SINGLE_SET)
  await linkSupersetWithNext(db, flyRow.id)
  for (const set of await db.sets.where('sessionId').equals(earlier.id).toArray()) await toggleSetDone(db, set.id)
  await finishSession(db, earlier.id, 2)

  const repeated = await startSession(db, { repeatSessionId: earlier.id, now: 3 })
  const detail = await getSessionDetail(db, repeated.id)
  expect(repeated.name).toBe('Push Day')
  expect(detail.exercises.map((entry) => [entry.exercise.id, entry.sets.length])).toEqual([
    [bench.id, 3],
    [fly.id, 1],
    [curl.id, 1],
  ])
  expect(detail.exercises[0].sets[0].kind).toBe('warmup')
  const [, flyEntry, curlEntry] = detail.exercises.map((entry) => entry.sessionExercise.supersetId)
  expect(flyEntry).toBeDefined()
  expect(curlEntry).toBe(flyEntry)
})

test('addExerciseToSession appends an exercise with four sets, the first a warm-up', async () => {
  const bench = makeExercise('Bench')
  const fly = makeExercise('Fly')
  await db.exercises.bulkAdd([bench, fly])
  const session = await startSession(db, {})
  await addExerciseToSession(db, session.id, bench.id)
  const added = await addExerciseToSession(db, session.id, fly.id)
  expect(added).toMatchObject({ sessionId: session.id, exerciseId: fly.id, order: 1, note: '' })
  const detail = await getSessionDetail(db, session.id)
  expect(detail.exercises.map((entry) => entry.exercise.id)).toEqual([bench.id, fly.id])
  expect(detail.exercises[1].sets.map((set) => set.kind)).toEqual(['warmup', undefined, undefined, undefined])
})

test('should swap the exercise in place and keep its set count when replacing an exercise', async () => {
  const bench = makeExercise('Bench')
  const dumbbell = makeExercise('Dumbbell Press')
  const fly = makeExercise('Fly')
  await db.exercises.bulkAdd([bench, dumbbell, fly])
  const session = await startSession(db, {})
  const replaced = await addExerciseToSession(db, session.id, bench.id, { sets: 2, warmupSets: 1 })
  await addExerciseToSession(db, session.id, fly.id)
  await db.sessionExercises.update(replaced.id, { note: 'Elbows in', supersetId: 'pair' })
  await replaceExerciseInSession(db, replaced.id, dumbbell.id)

  const detail = await getSessionDetail(db, session.id)
  expect(detail.exercises[0].sessionExercise).toMatchObject({ id: replaced.id, exerciseId: dumbbell.id, order: 0, note: '', supersetId: 'pair' })
  expect(detail.exercises[0].sets.map((set) => [set.exerciseId, set.kind])).toEqual([
    [dumbbell.id, 'warmup'],
    [dumbbell.id, undefined],
  ])
})

test('should prefill from history when replacing an exercise', async () => {
  const bench = makeExercise('Bench')
  const dumbbell = makeExercise('Dumbbell Press')
  await db.exercises.bulkAdd([bench, dumbbell])
  const earlier = await startSession(db, { now: 1 })
  await addExerciseToSession(db, earlier.id, dumbbell.id, SINGLE_SET)
  const [logged] = (await getSessionDetail(db, earlier.id)).exercises[0].sets
  await updateSet(db, logged.id, { weightKg: 30, reps: 10 })
  await toggleSetDone(db, logged.id)
  await finishSession(db, earlier.id, 2)
  const session = await startSession(db, { now: 3 })
  const row = await addExerciseToSession(db, session.id, bench.id, SINGLE_SET)
  await replaceExerciseInSession(db, row.id, dumbbell.id)

  const [set] = (await getSessionDetail(db, session.id)).exercises[0].sets
  expect(set).toMatchObject({ weightKg: 30, reps: 10, done: false })
})

test('removeExerciseFromSession deletes its sets and renumbers the rest', async () => {
  const exercises = [makeExercise('A'), makeExercise('B'), makeExercise('C')]
  const template = await seedTemplate(exercises)
  const session = await startSession(db, { templateId: template.id })
  const detail = await getSessionDetail(db, session.id)
  const removed = detail.exercises[1].sessionExercise
  await removeExerciseFromSession(db, removed.id)

  const after = await getSessionDetail(db, session.id)
  expect(after.exercises.map((entry) => entry.exercise.id)).toEqual([exercises[0].id, exercises[2].id])
  expect(after.exercises.map((entry) => entry.sessionExercise.order)).toEqual([0, 1])
  expect(await db.sets.where('sessionExerciseId').equals(removed.id).count()).toBe(0)
})

test('reorderExercise moves an exercise to a new position and keeps the others in order', async () => {
  const exercises = [makeExercise('A'), makeExercise('B'), makeExercise('C'), makeExercise('D')]
  const template = await seedTemplate(exercises)
  const session = await startSession(db, { templateId: template.id })
  const namesInOrder = async () => (await getSessionDetail(db, session.id)).exercises.map((entry) => entry.exercise.name)

  await reorderExercise(db, session.id, 3, 0)
  expect(await namesInOrder()).toEqual(['D', 'A', 'B', 'C'])
  await reorderExercise(db, session.id, 0, 2)
  expect(await namesInOrder()).toEqual(['A', 'B', 'D', 'C'])
  await reorderExercise(db, session.id, 1, 9)
  expect(await namesInOrder()).toEqual(['A', 'B', 'D', 'C'])
  const orders = (await getSessionDetail(db, session.id)).exercises.map((entry) => entry.sessionExercise.order)
  expect(orders).toEqual([0, 1, 2, 3])
})

test('moveExercise swaps with the neighbour and is a no-op at the edges', async () => {
  const exercises = [makeExercise('A'), makeExercise('B'), makeExercise('C')]
  const template = await seedTemplate(exercises)
  const session = await startSession(db, { templateId: template.id })
  const [first] = (await getSessionDetail(db, session.id)).exercises.map((entry) => entry.sessionExercise)
  const namesInOrder = async () =>
    (await getSessionDetail(db, session.id)).exercises.map((entry) => entry.exercise.name)

  await moveExercise(db, first.id, 'up')
  expect(await namesInOrder()).toEqual(['A', 'B', 'C'])
  await moveExercise(db, first.id, 'down')
  expect(await namesInOrder()).toEqual(['B', 'A', 'C'])
  await moveExercise(db, first.id, 'up')
  expect(await namesInOrder()).toEqual(['A', 'B', 'C'])
  const last = (await getSessionDetail(db, session.id)).exercises[2].sessionExercise
  await moveExercise(db, last.id, 'down')
  expect(await namesInOrder()).toEqual(['A', 'B', 'C'])
})

test('addSet appends an empty set with the next order', async () => {
  const bench = makeExercise('Bench')
  const template = await seedTemplate([bench])
  const session = await startSession(db, { templateId: template.id })
  const sessionExercise = (await getSessionDetail(db, session.id)).exercises[0].sessionExercise
  const added = await addSet(db, sessionExercise.id)
  expect(added).toMatchObject({
    sessionId: session.id,
    sessionExerciseId: sessionExercise.id,
    exerciseId: bench.id,
    order: 2,
    done: false,
  })
  expect(await orderedSetIds(sessionExercise.id)).toHaveLength(3)
})

test('updateSet writes only the given fields and clears fields set to undefined', async () => {
  const template = await seedTemplate([makeExercise('Bench')])
  const session = await startSession(db, { templateId: template.id })
  const [set] = (await getSessionDetail(db, session.id)).exercises[0].sets

  await updateSet(db, set.id, { weightKg: 60, reps: 8 })
  expect(await db.sets.get(set.id)).toMatchObject({ weightKg: 60, reps: 8, done: false })

  await updateSet(db, set.id, { durationSec: 30 })
  expect(await db.sets.get(set.id)).toMatchObject({ weightKg: 60, reps: 8, durationSec: 30 })

  await updateSet(db, set.id, { weightKg: undefined })
  const cleared = await db.sets.get(set.id)
  expect(cleared?.weightKg).toBeUndefined()
  expect(cleared).toMatchObject({ reps: 8, durationSec: 30, order: 0 })
})

test('updateSet throws for a missing set', async () => {
  await expect(updateSet(db, 'missing', { reps: 1 })).rejects.toThrow('Set not found')
})

test('removeSet renumbers the remaining sets', async () => {
  const template = await seedTemplate([makeExercise('A'), makeExercise('B')])
  const session = await startSession(db, { templateId: template.id })
  const { sessionExercise, sets } = (await getSessionDetail(db, session.id)).exercises[1]
  await removeSet(db, sets[0].id)
  expect(await orderedSetIds(sessionExercise.id)).toEqual([sets[1].id, sets[2].id])
})

test('moveSet swaps with the neighbour and is a no-op at the edges', async () => {
  const template = await seedTemplate([makeExercise('A'), makeExercise('B')])
  const session = await startSession(db, { templateId: template.id })
  const { sessionExercise, sets } = (await getSessionDetail(db, session.id)).exercises[1]
  const ids = sets.map((set) => set.id)

  await moveSet(db, ids[0], 'up')
  expect(await orderedSetIds(sessionExercise.id)).toEqual(ids)
  await moveSet(db, ids[0], 'down')
  expect(await orderedSetIds(sessionExercise.id)).toEqual([ids[1], ids[0], ids[2]])
  await moveSet(db, ids[2], 'down')
  expect(await orderedSetIds(sessionExercise.id)).toEqual([ids[1], ids[0], ids[2]])
})

test('toggleSetDone sets and removes completedAt', async () => {
  const template = await seedTemplate([makeExercise('Bench')])
  const session = await startSession(db, { templateId: template.id })
  const [set] = (await getSessionDetail(db, session.id)).exercises[0].sets

  const done = await toggleSetDone(db, set.id, 1234)
  expect(done).toMatchObject({ done: true, completedAt: 1234 })
  expect(await db.sets.get(set.id)).toEqual(done)

  const undone = await toggleSetDone(db, set.id, 2000)
  expect(undone.done).toBe(false)
  expect('completedAt' in undone).toBe(false)
  expect((await db.sets.get(set.id))?.completedAt).toBeUndefined()
})

test('finishSession drops empty sets and emptied exercises, keeps the rest in order', async () => {
  const exercises = [makeExercise('A'), makeExercise('B'), makeExercise('C')]
  const template = await seedTemplate(exercises)
  const session = await startSession(db, { templateId: template.id })
  const detail = await getSessionDetail(db, session.id)
  const [exerciseA, , exerciseC] = detail.exercises

  await updateSet(db, exerciseA.sets[1].id, { reps: 5 })
  await toggleSetDone(db, exerciseC.sets[0].id)
  await finishSession(db, session.id, 9000)

  const after = await getSessionDetail(db, session.id)
  expect(after.session.endedAt).toBe(9000)
  expect(after.exercises.map((entry) => entry.exercise.name)).toEqual(['A', 'C'])
  expect(after.exercises.map((entry) => entry.sessionExercise.order)).toEqual([0, 1])
  expect(after.exercises[0].sets.map((set) => set.id)).toEqual([exerciseA.sets[1].id])
  expect(after.exercises[0].sets[0].order).toBe(0)
  expect(after.exercises[1].sets.map((set) => set.id)).toEqual([exerciseC.sets[0].id])
  expect(await db.sets.count()).toBe(2)
  expect(await db.sessionExercises.count()).toBe(2)
})

test('finishSession and getSessionDetail throw for a missing session', async () => {
  await expect(finishSession(db, 'missing')).rejects.toThrow('Session not found')
  await expect(getSessionDetail(db, 'missing')).rejects.toThrow('Session not found')
})

test('discardSession deletes the session, its exercises and its sets', async () => {
  const template = await seedTemplate([makeExercise('A'), makeExercise('B')])
  const session = await startSession(db, { templateId: template.id })
  const other = await seedTemplate([makeExercise('Other')], { name: 'Other' })
  await discardSession(db, session.id)
  expect(await db.sessions.count()).toBe(0)
  expect(await db.sessionExercises.count()).toBe(0)
  expect(await db.sets.count()).toBe(0)
  await expect(startSession(db, { templateId: other.id })).resolves.toBeDefined()
})

test('getSessionDetail includes archived exercises and skips rows whose exercise is missing', async () => {
  const archived = makeExercise('Old', { archived: true })
  const vanished = makeExercise('Vanished')
  const template = await seedTemplate([archived, vanished])
  const session = await startSession(db, { templateId: template.id })
  await db.exercises.delete(vanished.id)
  const detail = await getSessionDetail(db, session.id)
  expect(detail.exercises.map((entry) => entry.exercise.id)).toEqual([archived.id])
})

test('logged sets survive reopening the database', async () => {
  const name = `session-repo-reopen-${crypto.randomUUID()}`
  const writer = createDb(name)
  const exercises = [makeExercise('Bench'), makeExercise('Fly')]
  await writer.exercises.bulkAdd(exercises)
  await writer.templates.add({
    id: 'template',
    name: 'Push Day',
    isDefault: false,
    archived: false,
    exercises: exercises.map((exercise) => ({ exerciseId: exercise.id, sets: 3 })),
    updatedAt: 1,
  })
  const session = await startSession(writer, { templateId: 'template', now: 100 })
  const written = await getSessionDetail(writer, session.id)
  await updateSet(writer, written.exercises[0].sets[0].id, { weightKg: 80, reps: 5 })
  await toggleSetDone(writer, written.exercises[0].sets[0].id, 200)
  await updateSet(writer, written.exercises[1].sets[1].id, { reps: 12 })
  const activeBefore = await getActiveSession(writer)
  const detailBefore = await getSessionDetail(writer, session.id)
  writer.close()

  const reader = createDb(name)
  try {
    expect(await getActiveSession(reader)).toEqual(activeBefore)
    expect(await getSessionDetail(reader, session.id)).toEqual(detailBefore)
    expect(detailBefore.exercises[0].sets[0]).toMatchObject({ weightKg: 80, reps: 5, done: true, completedAt: 200 })
  } finally {
    reader.close()
  }
})

describe('prefill from the previous session', () => {
  async function finishedSessionWith(exercise: Exercise, values: { weightKg: number; reps: number }[]) {
    const session = await startSession(db, { now: 1000 })
    const sessionExercise = await addExerciseToSession(db, session.id, exercise.id, SINGLE_SET)
    const [firstSet] = await db.sets.where('sessionExerciseId').equals(sessionExercise.id).toArray()
    for (const [index, value] of values.entries()) {
      const set = index === 0 ? firstSet : await addSet(db, sessionExercise.id)
      await updateSet(db, set.id, value)
      await toggleSetDone(db, set.id)
    }
    await finishSession(db, session.id, 2000)
  }

  async function setsOf(sessionExerciseId: string) {
    return db.sets.where('sessionExerciseId').equals(sessionExerciseId).sortBy('order')
  }

  it('prefills template sets by index, then from the last created set', async () => {
    const exercise = makeExercise('Bench Press')
    const template = await seedTemplate([exercise], { exercises: [{ exerciseId: exercise.id, sets: 3 }] })
    await finishedSessionWith(exercise, [
      { weightKg: 60, reps: 8 },
      { weightKg: 62.5, reps: 6 },
    ])

    const session = await startSession(db, { templateId: template.id })
    const detail = await getSessionDetail(db, session.id)

    const sets = detail.exercises[0].sets
    expect(sets.map((set) => [set.weightKg, set.reps])).toEqual([
      [60, 8],
      [62.5, 6],
      [62.5, 6],
    ])
    expect(sets.every((set) => !set.done && set.isPrefilled === true)).toBe(true)
  })

  it('prefills the first set of an added exercise', async () => {
    const exercise = makeExercise('Bench Press')
    await db.exercises.add(exercise)
    await finishedSessionWith(exercise, [{ weightKg: 60, reps: 8 }])
    const session = await startSession(db, {})

    const sessionExercise = await addExerciseToSession(db, session.id, exercise.id, SINGLE_SET)

    const [set] = await setsOf(sessionExercise.id)
    expect([set.weightKg, set.reps, set.isPrefilled]).toEqual([60, 8, true])
  })

  it('prefills an added set from the previous session, then from the last current set', async () => {
    const exercise = makeExercise('Bench Press')
    await db.exercises.add(exercise)
    await finishedSessionWith(exercise, [{ weightKg: 60, reps: 8 }])
    const session = await startSession(db, {})
    const sessionExercise = await addExerciseToSession(db, session.id, exercise.id, SINGLE_SET)
    const [firstSet] = await setsOf(sessionExercise.id)
    await updateSet(db, firstSet.id, { weightKg: 65, reps: 5 })

    const added = await addSet(db, sessionExercise.id)

    expect([added.weightKg, added.reps]).toEqual([65, 5])
  })

  it('leaves sets empty and unflagged when there is no history', async () => {
    const exercise = makeExercise('Bench Press')
    await db.exercises.add(exercise)
    const session = await startSession(db, {})

    const sessionExercise = await addExerciseToSession(db, session.id, exercise.id, SINGLE_SET)

    const [set] = await setsOf(sessionExercise.id)
    expect(set.isPrefilled).toBeUndefined()
    expect(set.weightKg).toBeUndefined()
  })

  describe('finishing with prefilled sets', () => {
    async function startWithPrefilledSet() {
      const exercise = makeExercise('Bench Press')
      await db.exercises.add(exercise)
      await finishedSessionWith(exercise, [{ weightKg: 60, reps: 8 }])
      const session = await startSession(db, {})
      const sessionExercise = await addExerciseToSession(db, session.id, exercise.id, SINGLE_SET)
      const [set] = await setsOf(sessionExercise.id)
      return { session, sessionExercise, set }
    }

    it('drops an untouched prefilled set', async () => {
      const { session, sessionExercise } = await startWithPrefilledSet()
      await finishSession(db, session.id)
      expect(await setsOf(sessionExercise.id)).toEqual([])
      expect(await db.sessionExercises.get(sessionExercise.id)).toBeUndefined()
    })

    it('keeps a prefilled set the user edited without ticking', async () => {
      const { session, sessionExercise, set } = await startWithPrefilledSet()
      await updateSet(db, set.id, { reps: 9 })
      await finishSession(db, session.id)
      const [kept] = await setsOf(sessionExercise.id)
      expect([kept.weightKg, kept.reps, kept.isPrefilled]).toEqual([60, 9, undefined])
    })

    it('keeps a prefilled set ticked done', async () => {
      const { session, sessionExercise, set } = await startWithPrefilledSet()
      await toggleSetDone(db, set.id)
      await finishSession(db, session.id)
      const [kept] = await setsOf(sessionExercise.id)
      expect([kept.done, kept.weightKg, kept.isPrefilled]).toEqual([true, 60, undefined])
    })
  })

  it('keeps an exercise with a note when all its sets were dropped', async () => {
    const exercise = makeExercise('Bench Press')
    await db.exercises.add(exercise)
    const session = await startSession(db, {})
    const sessionExercise = await addExerciseToSession(db, session.id, exercise.id, SINGLE_SET)
    await db.sessionExercises.update(sessionExercise.id, { note: '  felt strong  ' })

    await finishSession(db, session.id)

    expect(await setsOf(sessionExercise.id)).toEqual([])
    expect(await db.sessionExercises.get(sessionExercise.id)).toBeDefined()
  })

  it('drops an exercise whose note is only whitespace', async () => {
    const exercise = makeExercise('Bench Press')
    await db.exercises.add(exercise)
    const session = await startSession(db, {})
    const sessionExercise = await addExerciseToSession(db, session.id, exercise.id, SINGLE_SET)
    await db.sessionExercises.update(sessionExercise.id, { note: '   ' })

    await finishSession(db, session.id)

    expect(await db.sessionExercises.get(sessionExercise.id)).toBeUndefined()
  })
})

describe('history', () => {
  async function seedFinishedSession(name: string, startedAt: number, exercises: Exercise[]) {
    await db.exercises.bulkPut(exercises)
    const session = await startSession(db, { now: startedAt })
    await db.sessions.update(session.id, { name })
    for (const exercise of exercises) await addExerciseToSession(db, session.id, exercise.id, SINGLE_SET)
    const detail = await getSessionDetail(db, session.id)
    for (const set of detail.exercises.flatMap((entry) => entry.sets)) {
      await updateSet(db, set.id, { weightKg: 100, reps: 5 })
      await toggleSetDone(db, set.id)
    }
    await finishSession(db, session.id, startedAt + 60_000)
    return session
  }

  test('listFinishedSessions returns newest first with duration, exercise count and done weight_reps volume', async () => {
    const bench = makeExercise('Bench')
    const plank = makeExercise('Plank', { setType: 'time' })
    await seedFinishedSession('Old', 1000, [bench])
    await seedFinishedSession('New', 5000, [bench, plank])
    await startSession(db, { now: 9000 })

    const list = await listFinishedSessions(db)
    expect(list.map((item) => item.session.name)).toEqual(['New', 'Old'])
    expect(list[0]).toMatchObject({ durationMs: 60_000, exerciseCount: 2, volumeKg: 500 })
    expect(list[1]).toMatchObject({ exerciseCount: 1, volumeKg: 500 })
  })

  test('deleteSession removes the session, its exercises and its sets only', async () => {
    const bench = makeExercise('Bench')
    const kept = await seedFinishedSession('Kept', 1000, [bench])
    const removed = await seedFinishedSession('Removed', 5000, [bench])
    await deleteSession(db, removed.id)
    expect(await db.sessions.get(removed.id)).toBeUndefined()
    expect(await db.sessionExercises.where('sessionId').equals(removed.id).count()).toBe(0)
    expect(await db.sets.where('sessionId').equals(removed.id).count()).toBe(0)
    expect(await db.sessionExercises.where('sessionId').equals(kept.id).count()).toBe(1)
  })

  test('addSet and addExerciseToSession on a finished session create plain empty sets', async () => {
    const bench = makeExercise('Bench')
    const finished = await seedFinishedSession('Done', 1000, [bench])
    const sessionExercise = (await getSessionDetail(db, finished.id)).exercises[0].sessionExercise
    const added = await addSet(db, sessionExercise.id)
    expect(added).toMatchObject({ done: false })
    expect(added.weightKg).toBeUndefined()
    expect(added.reps).toBeUndefined()
    expect(added.isPrefilled).toBeFalsy()

    const other = makeExercise('Row')
    await db.exercises.add(other)
    const addedExercise = await addExerciseToSession(db, finished.id, other.id)
    const [set] = await db.sets.where('sessionExerciseId').equals(addedExercise.id).toArray()
    expect(set.isPrefilled).toBeFalsy()
  })

  test('addExerciseToSession on a finished session does not prefill from history', async () => {
    const bench = makeExercise('Bench')
    await seedFinishedSession('Earlier', 1000, [bench])
    const later = await seedFinishedSession('Later', 5000, [])
    const added = await addExerciseToSession(db, later.id, bench.id)
    const [set] = await db.sets.where('sessionExerciseId').equals(added.id).toArray()
    expect(set.weightKg).toBeUndefined()
    expect(set.isPrefilled).toBeFalsy()
  })
})

describe('updateFinishedSession', () => {
  const HOUR_MS = 3_600_000

  async function seedFinished() {
    const bench = makeExercise('Bench')
    await db.exercises.add(bench)
    const session = await startSession(db, { now: 10 * HOUR_MS })
    await addExerciseToSession(db, session.id, bench.id, SINGLE_SET)
    const [set] = (await getSessionDetail(db, session.id)).exercises[0].sets
    await updateSet(db, set.id, { weightKg: 100, reps: 5 })
    await toggleSetDone(db, set.id, 10 * HOUR_MS + 60_000)
    await finishSession(db, session.id, 11 * HOUR_MS)
    return { session, setId: set.id }
  }

  it('should save the new name, start and end time', async () => {
    const { session } = await seedFinished()
    await updateFinishedSession(db, session.id, { name: ' Legs ', startedAt: 8 * HOUR_MS, durationMin: 45 }, 20 * HOUR_MS)
    expect(await db.sessions.get(session.id)).toMatchObject({ name: 'Legs', startedAt: 8 * HOUR_MS, endedAt: 8 * HOUR_MS + 45 * 60_000 })
  })

  it('should move set timestamps with the start time', async () => {
    const { session, setId } = await seedFinished()
    await updateFinishedSession(db, session.id, { name: 'Legs', startedAt: 8 * HOUR_MS, durationMin: 45 }, 20 * HOUR_MS)
    expect((await db.sets.get(setId))?.completedAt).toBe(8 * HOUR_MS + 60_000)
  })

  it('should reject an empty name', async () => {
    const { session } = await seedFinished()
    await expect(updateFinishedSession(db, session.id, { name: ' ', startedAt: 8 * HOUR_MS, durationMin: 45 }, 20 * HOUR_MS)).rejects.toThrow('name')
  })

  it('should reject a start time in the future', async () => {
    const { session } = await seedFinished()
    await expect(updateFinishedSession(db, session.id, { name: 'Legs', startedAt: 30 * HOUR_MS, durationMin: 45 }, 20 * HOUR_MS)).rejects.toThrow('future')
  })

  it('should reject a duration of zero minutes', async () => {
    const { session } = await seedFinished()
    await expect(updateFinishedSession(db, session.id, { name: 'Legs', startedAt: 8 * HOUR_MS, durationMin: 0 }, 20 * HOUR_MS)).rejects.toThrow('Duration')
  })

  it('should refuse to edit a workout that is still running', async () => {
    const running = await startSession(db, { now: 10 * HOUR_MS })
    await expect(updateFinishedSession(db, running.id, { name: 'Legs', startedAt: 8 * HOUR_MS, durationMin: 45 }, 20 * HOUR_MS)).rejects.toThrow('not found')
  })
})

describe('countSetsToDrop', () => {
  const baseSet: SetEntry = { id: 's', sessionId: 'x', sessionExerciseId: 'y', exerciseId: 'z', order: 0, done: false }

  test('counts empty and prefilled unticked sets only', () => {
    const sets: SetEntry[] = [
      { ...baseSet, id: 'empty' },
      { ...baseSet, id: 'prefilled', weightKg: 60, reps: 8, isPrefilled: true },
      { ...baseSet, id: 'typed', weightKg: 60 },
      { ...baseSet, id: 'done', weightKg: 60, done: true },
      { ...baseSet, id: 'done-empty', done: true },
    ]
    expect(countSetsToDrop(sets)).toBe(2)
  })

  test('matches what finishSession deletes', async () => {
    const exercise = makeExercise('Bench')
    await db.exercises.add(exercise)
    const session = await startSession(db, {})
    const sessionExercise = await addExerciseToSession(db, session.id, exercise.id, SINGLE_SET)
    await addSet(db, sessionExercise.id)
    await addSet(db, sessionExercise.id)
    await updateSet(db, (await db.sets.toArray())[0].id, { weightKg: 50 })
    const before = await db.sets.toArray()
    await finishSession(db, session.id)
    expect(countSetsToDrop(before)).toBe(before.length - (await db.sets.count()))
  })
})

describe('set plans', () => {
  it('should prefill a warm-up at half the last working weight', async () => {
    const exercise = makeExercise('Bench Press')
    await db.exercises.add(exercise)
    const first = await startSession(db, {})
    const firstExercise = await addExerciseToSession(db, first.id, exercise.id, SINGLE_SET)
    const [set] = await db.sets.where('sessionExerciseId').equals(firstExercise.id).toArray()
    await updateSet(db, set.id, { weightKg: 80, reps: 8 })
    await toggleSetDone(db, set.id)
    await finishSession(db, first.id, 2000)

    const second = await startSession(db, {})
    const added = await addExerciseToSession(db, second.id, exercise.id)
    const sets = await db.sets.where('sessionExerciseId').equals(added.id).sortBy('order')

    expect(sets.map((row) => [row.kind, row.weightKg, row.reps])).toEqual([
      ['warmup', 40, 10],
      [undefined, 80, 8],
      [undefined, 80, 8],
      [undefined, 80, 8],
    ])
  })

  it('should start a template exercise with its warm-up sets', async () => {
    const exercise = makeExercise('Row')
    const template = await seedTemplate([exercise], { exercises: [{ exerciseId: exercise.id, sets: 4, warmupSets: 1 }] })
    const session = await startSession(db, { templateId: template.id })
    const detail = await getSessionDetail(db, session.id)
    expect(detail.exercises[0].sets.map((set) => set.kind ?? 'normal')).toEqual(['warmup', 'normal', 'normal', 'normal'])
  })

  it('should leave warm-ups out of the workout volume', async () => {
    const exercise = makeExercise('Squat')
    await db.exercises.add(exercise)
    const session = await startSession(db, { now: 1000 })
    const added = await addExerciseToSession(db, session.id, exercise.id, { sets: 2, warmupSets: 1 })
    for (const set of await db.sets.where('sessionExerciseId').equals(added.id).toArray()) {
      await updateSet(db, set.id, { weightKg: 100, reps: 5 })
      await toggleSetDone(db, set.id)
    }
    await finishSession(db, session.id, 2000)
    expect((await listFinishedSessions(db))[0].volumeKg).toBe(500)
  })

  it('should set working sets to the target weight and rescale warm-ups when applying a suggestion', async () => {
    const exercise = makeExercise('Press')
    await db.exercises.add(exercise)
    const session = await startSession(db, {})
    const added = await addExerciseToSession(db, session.id, exercise.id, { sets: 2, warmupSets: 1 })
    await applyTargetWeight(db, added.id, 60, 8)
    const sets = await db.sets.where('sessionExerciseId').equals(added.id).sortBy('order')
    expect(sets.map((row) => [row.kind ?? 'normal', row.weightKg, row.reps])).toEqual([
      ['warmup', 30, 10],
      ['normal', 60, 8],
    ])
  })

  it('should leave done sets alone when applying a suggestion', async () => {
    const exercise = makeExercise('Curl')
    await db.exercises.add(exercise)
    const session = await startSession(db, {})
    const added = await addExerciseToSession(db, session.id, exercise.id, { sets: 2, warmupSets: 0 })
    const [first] = await db.sets.where('sessionExerciseId').equals(added.id).sortBy('order')
    await updateSet(db, first.id, { weightKg: 20, reps: 10 })
    await toggleSetDone(db, first.id)
    await applyTargetWeight(db, added.id, 25, 8)
    expect((await db.sets.get(first.id))?.weightKg).toBe(20)
  })
})

describe('supersets and RPE', () => {
  async function startWithExercises(count: number) {
    const session = await startSession(db, {})
    const added = []
    for (let index = 0; index < count; index += 1) {
      const exercise = makeExercise(`Exercise ${index}`)
      await db.exercises.add(exercise)
      added.push(await addExerciseToSession(db, session.id, exercise.id, SINGLE_SET))
    }
    return added
  }

  it('should put an exercise and the next one in the same superset', async () => {
    const [first, second] = await startWithExercises(2)
    await linkSupersetWithNext(db, first.id)
    const rows = await db.sessionExercises.bulkGet([first.id, second.id])
    expect(rows[0]?.supersetId).toBe(rows[1]?.supersetId)
  })

  it('should extend an existing superset to a third exercise', async () => {
    const [first, second, third] = await startWithExercises(3)
    await linkSupersetWithNext(db, first.id)
    await linkSupersetWithNext(db, second.id)
    const rows = await db.sessionExercises.bulkGet([first.id, third.id])
    expect(rows[1]?.supersetId).toBe(rows[0]?.supersetId)
  })

  it('should dissolve a two-exercise superset when one leaves', async () => {
    const [first, second] = await startWithExercises(2)
    await linkSupersetWithNext(db, first.id)
    await leaveSuperset(db, first.id)
    expect((await db.sessionExercises.get(second.id))?.supersetId).toBeUndefined()
  })

  it('should store and clear the RPE of a set', async () => {
    const [first] = await startWithExercises(1)
    const [set] = await db.sets.where('sessionExerciseId').equals(first.id).toArray()
    await setSetRpe(db, set.id, 8.5)
    await setSetRpe(db, set.id, undefined)
    expect((await db.sets.get(set.id))?.rpe).toBeUndefined()
  })
})

describe('template supersets', () => {
  it('should start linked template exercises as one superset', async () => {
    const press = makeExercise('Press')
    const row = makeExercise('Row')
    const template = await seedTemplate([press, row], {
      exercises: [
        { exerciseId: press.id, sets: 1, supersetId: 'template-group' },
        { exerciseId: row.id, sets: 1, supersetId: 'template-group' },
      ],
    })
    const session = await startSession(db, { templateId: template.id })
    const rows = await db.sessionExercises.where('sessionId').equals(session.id).sortBy('order')
    expect(rows[0].supersetId !== undefined && rows[0].supersetId === rows[1].supersetId).toBe(true)
  })
})

describe('restoreSet', () => {
  it('should put a removed set back in its old place', async () => {
    const exercise = makeExercise('Bench')
    await db.exercises.add(exercise)
    const session = await startSession(db, {})
    const added = await addExerciseToSession(db, session.id, exercise.id, { sets: 3, warmupSets: 0 })
    const before = await db.sets.where('sessionExerciseId').equals(added.id).sortBy('order')
    const removed = await removeSet(db, before[1].id)
    await restoreSet(db, removed!)
    const after = await db.sets.where('sessionExerciseId').equals(added.id).sortBy('order')
    expect(after.map((set) => set.id)).toEqual(before.map((set) => set.id))
  })
})

describe('target reps from a template', () => {
  it('should fill the target reps into the working sets of an exercise that is new to the person', async () => {
    const bench = makeExercise('Bench')
    const template = await seedTemplate([bench], { exercises: [{ exerciseId: bench.id, sets: 3, warmupSets: 1, reps: 8, repsTo: 12 }] })
    const session = await startSession(db, { templateId: template.id })
    const [{ sets }] = (await getSessionDetail(db, session.id)).exercises
    expect(sets.map((set) => [set.kind ?? 'normal', set.reps, set.weightKg])).toEqual([['warmup', undefined, undefined], ['normal', 8, undefined], ['normal', 8, undefined]])
    expect(sets.map((set) => set.isPrefilled === true)).toEqual([false, true, true])
  })

  it('should let last time win over the target reps', async () => {
    const bench = makeExercise('Bench')
    const template = await seedTemplate([bench], { exercises: [{ exerciseId: bench.id, sets: 2, reps: 8 }] })
    const first = await startSession(db, { templateId: template.id })
    for (const set of await db.sets.where('sessionId').equals(first.id).toArray()) await db.sets.update(set.id, { weightKg: 60, reps: 11, done: true })
    await finishSession(db, first.id)
    const second = await startSession(db, { templateId: template.id })
    const [{ sets }] = (await getSessionDetail(db, second.id)).exercises
    expect(sets.map((set) => [set.weightKg, set.reps])).toEqual([[60, 11], [60, 11]])
  })

  it('should leave the sets of a template without target reps empty, as before', async () => {
    const bench = makeExercise('Bench')
    const template = await seedTemplate([bench])
    const session = await startSession(db, { templateId: template.id })
    const [{ sets }] = (await getSessionDetail(db, session.id)).exercises
    expect(sets.map((set) => set.reps)).toEqual([undefined, undefined])
  })
})
