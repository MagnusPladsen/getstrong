import { createDb, type GetStrongDb } from '@/db/db'
import { comparableName, loadHistorySummary, loadHistorySummaryOnce } from './history-summary'

let db: GetStrongDb
let dbCount = 0

beforeEach(() => {
  db = createDb(`history-summary-${dbCount++}`)
})

async function addSession(id: string, startedAt: number, exerciseIds: string[], extra: { name?: string; templateId?: string; isOpen?: boolean } = {}) {
  await db.sessions.add({ id, name: extra.name ?? 'Workout', templateId: extra.templateId, startedAt, endedAt: extra.isOpen ? undefined : startedAt + 1, comment: '' })
  await db.sessionExercises.bulkAdd(exerciseIds.map((exerciseId, order) => ({ id: `${id}-${order}`, sessionId: id, exerciseId, order, note: '' })))
}

test('should list finished workouts newest first, with their exercises in order', async () => {
  await addSession('old', 100, ['squat', 'curl'], { name: 'Leg day', templateId: 'legs' })
  await addSession('new', 200, ['bench'])
  expect(await loadHistorySummary(db)).toEqual({
    sessions: [
      { name: '', templateId: undefined, startedAt: 200, exerciseIds: ['bench'] },
      { name: 'Leg day', templateId: 'legs', startedAt: 100, exerciseIds: ['squat', 'curl'] },
    ],
  })
})

test('should order exercises by their place in the workout, not by when the rows were written', async () => {
  await db.sessions.add({ id: 'one', name: 'A', startedAt: 1, endedAt: 2, comment: '' })
  await db.sessionExercises.bulkAdd([
    { id: 'b', sessionId: 'one', exerciseId: 'second', order: 1, note: '' },
    { id: 'a', sessionId: 'one', exerciseId: 'first', order: 0, note: '' },
  ])
  expect((await loadHistorySummary(db)).sessions[0].exerciseIds).toEqual(['first', 'second'])
})

test('should leave out the workout that is still open, and workouts with no exercises', async () => {
  await addSession('open', 300, ['bench'], { isOpen: true })
  await addSession('empty', 250, [])
  await addSession('done', 200, ['squat'])
  expect((await loadHistorySummary(db)).sessions.map((session) => session.startedAt)).toEqual([200])
})

test('should count an exercise once when it was added twice', async () => {
  await addSession('twice', 100, ['bench', 'row', 'bench'])
  expect((await loadHistorySummary(db)).sessions[0].exerciseIds).toEqual(['bench', 'row'])
})

test('should keep only the newest workouts up to the limit', async () => {
  for (let index = 0; index < 5; index++) await addSession(`s${index}`, index, ['bench'])
  expect((await loadHistorySummary(db, 2)).sessions.map((session) => session.startedAt)).toEqual([4, 3])
})

test('should read each table once', async () => {
  for (let index = 0; index < 5; index++) await addSession(`s${index}`, index, ['bench', 'row'])
  const sessionReads = vi.spyOn(db.sessions, 'toArray')
  const rowReads = vi.spyOn(db.sessionExercises, 'toArray')
  const setReads = vi.spyOn(db.sets, 'toArray')
  await loadHistorySummary(db)
  expect([sessionReads.mock.calls.length, rowReads.mock.calls.length, setReads.mock.calls.length]).toEqual([1, 1, 0])
})

describe('kept for the launch', () => {
  test('should read the exercise rows once while no workout is finished in between', async () => {
    await addSession('done', 200, ['squat'])
    const rowReads = vi.spyOn(db.sessionExercises, 'toArray')
    const first = await loadHistorySummaryOnce(db)
    await addSession('open', 300, ['bench'], { isOpen: true })
    expect(await loadHistorySummaryOnce(db)).toBe(first)
    expect(rowReads).toHaveBeenCalledTimes(1)
  })

  test('should read again after another workout is finished', async () => {
    await addSession('done', 200, ['squat'])
    await loadHistorySummaryOnce(db)
    await addSession('later', 300, ['bench'])
    expect((await loadHistorySummaryOnce(db)).sessions.map((session) => session.exerciseIds)).toEqual([['bench'], ['squat']])
  })

  test('should read again after a workout is deleted', async () => {
    await addSession('done', 200, ['squat'])
    await addSession('later', 300, ['bench'])
    await loadHistorySummaryOnce(db)
    await db.sessions.delete('later')
    expect((await loadHistorySummaryOnce(db)).sessions.map((session) => session.exerciseIds)).toEqual([['squat']])
  })

  test('should not keep a read that failed', async () => {
    await addSession('done', 200, ['squat'])
    vi.spyOn(db.sessionExercises, 'toArray').mockRejectedValueOnce(new Error('broken'))
    await expect(loadHistorySummaryOnce(db)).rejects.toThrow('broken')
    expect((await loadHistorySummaryOnce(db)).sessions).toHaveLength(1)
  })
})

test.each(['Workout', 'Økt', 'trening', '  workout '])('should treat the generic name %j as no name', (name) => {
  expect(comparableName(name)).toBeUndefined()
})

test('should keep a real name', () => {
  expect(comparableName(' Push day ')).toBe('Push day')
})
