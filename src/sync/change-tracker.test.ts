import Dexie from 'dexie'
import { createDb, type GetStrongDb } from '@/db/db'
import type { Exercise } from '@/db/types'
import { runWithoutTracking } from './change-tracker'

let db: GetStrongDb

beforeEach(async () => {
  db = createDb(`change-tracker-${crypto.randomUUID()}`)
  await db.open()
})

afterEach(async () => {
  db.close()
  await Dexie.delete(db.name)
})

async function outbox() {
  await new Promise((resolve) => setTimeout(resolve, 0))
  return db.outbox.toArray()
}

const customExercise = {
  id: 'my-curl', name: 'My Curl', group: 'arms', equipment: 'cable', primaryMuscles: ['biceps'], secondaryMuscles: [],
  instructions: [], setType: 'weight_reps', isCustom: true, archived: false,
} as Exercise

describe('change tracking', () => {
  it('should queue a put when a session is added or updated', async () => {
    await db.sessions.add({ id: 's1', name: 'Push', startedAt: 1, comment: '' })
    await db.sessions.update('s1', { name: 'Push Day' })
    expect(await outbox()).toEqual([expect.objectContaining({ tableName: 'sessions', recordKey: 's1', isDelete: false })])
  })

  it('should queue a delete when sets are deleted with a where clause', async () => {
    await runWithoutTracking(db, () =>
      db.sets.bulkAdd(['a', 'b'].map((id, order) => ({ id, sessionId: 's1', sessionExerciseId: 'e1', exerciseId: 'x', order, done: false }))),
    )
    await db.sets.where('sessionId').equals('s1').delete()
    const entries = await outbox()
    expect(entries.map((entry) => [entry.recordKey, entry.isDelete]).sort()).toEqual([['a', true], ['b', true]])
  })

  it('should ignore built-in exercises and device-only settings', async () => {
    await db.exercises.add({ ...customExercise, id: 'built-in', isCustom: false })
    await db.settings.put({ key: 'activeRest', value: null })
    expect(await outbox()).toEqual([])
  })

  it('should track custom exercises and synced settings', async () => {
    await db.exercises.add(customExercise)
    await db.settings.put({ key: 'unit', value: 'lb' })
    expect((await outbox()).map((entry) => entry.tableName).sort()).toEqual(['exercises', 'settings'])
  })

  it('should not queue writes made inside runWithoutTracking', async () => {
    await runWithoutTracking(db, () => db.sessions.add({ id: 's1', name: 'Push', startedAt: 1, comment: '' }))
    expect(await outbox()).toEqual([])
  })

  it('should still queue a user write made while server rows are being applied', async () => {
    let release = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    const applying = runWithoutTracking(db, () => Dexie.waitFor(gate))
    await db.sessions.add({ id: 's1', name: 'Push', startedAt: 1, comment: '' })
    release()
    await applying
    expect(await outbox()).toHaveLength(1)
  })

  it('should keep only the latest entry per row', async () => {
    await db.sessions.add({ id: 's1', name: 'Push', startedAt: 1, comment: '' })
    await db.sessions.delete('s1')
    expect(await outbox()).toEqual([expect.objectContaining({ recordKey: 's1', isDelete: true })])
  })

  it('should not queue anything when a transaction is rolled back', async () => {
    await db
      .transaction('rw', db.sessions, async () => {
        await db.sessions.add({ id: 's1', name: 'Push', startedAt: 1, comment: '' })
        throw new Error('nope')
      })
      .catch(() => undefined)
    expect(await outbox()).toEqual([])
  })
})
