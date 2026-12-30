import Dexie from 'dexie'
import { createDb, type GetStrongDb } from '@/db/db'
import type { Session } from '@/db/types'
import { runWithoutTracking } from './change-tracker'
import { queueEverythingForUpload, syncNow } from './sync-engine'
import type { RemoteRecord, SyncRemote } from './sync-remote'

/** In-memory stand-in for the `records` table and `push_records` RPC: newer client time wins. */
class FakeRemote implements SyncRemote {
  rows = new Map<string, RemoteRecord>()
  private clock = 0
  isFailing = false

  async push(records: Omit<RemoteRecord, 'updatedAt'>[]): Promise<void> {
    if (this.isFailing) throw new Error('offline')
    for (const record of records) {
      const key = `${record.tableName}/${record.recordKey}`
      const existing = this.rows.get(key)
      if (existing && existing.clientUpdatedAt > record.clientUpdatedAt) continue
      this.clock += 1
      this.rows.set(key, { ...record, updatedAt: new Date(this.clock).toISOString() })
    }
  }

  async pull(since: string | undefined, limit: number): Promise<RemoteRecord[]> {
    return [...this.rows.values()]
      .filter((row) => since === undefined || row.updatedAt > since)
      .sort((first, second) => first.updatedAt.localeCompare(second.updatedAt))
      .slice(0, limit)
  }
}

const opened: GetStrongDb[] = []

async function newDevice(): Promise<GetStrongDb> {
  const db = createDb(`sync-engine-${crypto.randomUUID()}`)
  await db.open()
  opened.push(db)
  return db
}

afterEach(async () => {
  for (const db of opened.splice(0)) {
    db.close()
    await Dexie.delete(db.name)
  }
})

function session(id: string, name = 'Push'): Session {
  return { id, name, startedAt: 1, endedAt: 2, comment: '' }
}

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

describe('syncNow', () => {
  it('should push queued rows and clear the outbox', async () => {
    const db = await newDevice()
    const remote = new FakeRemote()
    await db.sessions.add(session('s1'))
    await settle()
    expect(await syncNow(db, remote)).toMatchObject({ pushed: 1 })
    expect(remote.rows.get('sessions/s1')?.data).toMatchObject({ name: 'Push' })
    expect(await db.outbox.count()).toBe(0)
  })

  it('should pull rows from another device and apply them without queueing them again', async () => {
    const [phone, laptop] = [await newDevice(), await newDevice()]
    const remote = new FakeRemote()
    await phone.sessions.add(session('s1'))
    await settle()
    await syncNow(phone, remote)
    expect(await syncNow(laptop, remote)).toMatchObject({ pulled: 1 })
    await settle()
    expect(await laptop.sessions.get('s1')).toMatchObject({ name: 'Push' })
    expect(await laptop.outbox.count()).toBe(0)
  })

  it('should delete a local row when the remote copy is deleted and newer', async () => {
    const [phone, laptop] = [await newDevice(), await newDevice()]
    const remote = new FakeRemote()
    await phone.sessions.add(session('s1'))
    await settle()
    await syncNow(phone, remote)
    await syncNow(laptop, remote)
    await phone.sessions.delete('s1')
    await settle()
    await syncNow(phone, remote)
    await syncNow(laptop, remote)
    expect(await laptop.sessions.get('s1')).toBeUndefined()
  })

  it('should keep a local edit that is newer than a remote delete', async () => {
    const [phone, laptop] = [await newDevice(), await newDevice()]
    const remote = new FakeRemote()
    await phone.sessions.add(session('s1'))
    await settle()
    await syncNow(phone, remote)
    await syncNow(laptop, remote)
    await phone.sessions.delete('s1')
    await settle()
    await new Promise((resolve) => setTimeout(resolve, 5))
    await laptop.sessions.update('s1', { name: 'Renamed' })
    await settle()
    await syncNow(phone, remote)
    await syncNow(laptop, remote)
    await syncNow(phone, remote)
    expect(await laptop.sessions.get('s1')).toMatchObject({ name: 'Renamed' })
    expect(await phone.sessions.get('s1')).toMatchObject({ name: 'Renamed' })
  })

  it('should merge two devices workouts', async () => {
    const [phone, laptop] = [await newDevice(), await newDevice()]
    const remote = new FakeRemote()
    await phone.sessions.add(session('phone-workout'))
    await laptop.sessions.add(session('laptop-workout'))
    await settle()
    await syncNow(phone, remote)
    await syncNow(laptop, remote)
    await syncNow(phone, remote)
    const ids = async (db: GetStrongDb) => (await db.sessions.toArray()).map((row) => row.id).sort()
    expect(await ids(phone)).toEqual(['laptop-workout', 'phone-workout'])
    expect(await ids(laptop)).toEqual(['laptop-workout', 'phone-workout'])
  })

  it('should leave the outbox untouched when push fails', async () => {
    const db = await newDevice()
    const remote = new FakeRemote()
    remote.isFailing = true
    await db.sessions.add(session('s1'))
    await settle()
    await expect(syncNow(db, remote)).rejects.toThrow('offline')
    expect(await db.outbox.count()).toBe(1)
  })

  it('should pick up a row that committed late with a slightly older server time', async () => {
    const laptop = await newDevice()
    const remote = new FakeRemote()
    remote.rows.set('sessions/new', { tableName: 'sessions', recordKey: 'new', data: session('new'), clientUpdatedAt: 2, isDeleted: false, updatedAt: '2026-12-09T10:00:10.000Z' })
    await syncNow(laptop, remote)
    remote.rows.set('sessions/late', { tableName: 'sessions', recordKey: 'late', data: session('late'), clientUpdatedAt: 1, isDeleted: false, updatedAt: '2026-12-09T10:00:05.000Z' })
    await syncNow(laptop, remote)
    expect(await laptop.sessions.get('late')).toBeDefined()
  })

  it('should pull more rows than one page', async () => {
    const [phone, laptop] = [await newDevice(), await newDevice()]
    const remote = new FakeRemote()
    await phone.sessions.bulkAdd(Array.from({ length: 1205 }, (_, index) => session(`s${index}`)))
    await settle()
    await syncNow(phone, remote)
    await syncNow(laptop, remote)
    expect(await laptop.sessions.count()).toBe(1205)
  })
})

describe('queueEverythingForUpload', () => {
  it('should upload rows written before tracking existed', async () => {
    const db = await newDevice()
    const remote = new FakeRemote()
    await runWithoutTracking(db, () => db.sessions.add(session('old-workout')))
    await db.settings.put({ key: 'activeRest', value: null })
    await settle()
    expect(await queueEverythingForUpload(db)).toBe(1)
    await syncNow(db, remote)
    expect([...remote.rows.keys()]).toEqual(['sessions/old-workout'])
  })
})

describe('templates with target reps', () => {
  it('should reach another device with the reps in the synced row', async () => {
    const [phone, laptop] = [await newDevice(), await newDevice()]
    const remote = new FakeRemote()
    const exercises = [{ exerciseId: 'bench', sets: 3, reps: 8, repsTo: 12 }]
    await phone.templates.add({ id: 't1', name: 'Push', isDefault: false, archived: false, exercises, updatedAt: 1 })
    await settle()
    await syncNow(phone, remote)
    expect(remote.rows.get('templates/t1')?.data).toMatchObject({ exercises })
    await syncNow(laptop, remote)
    expect((await laptop.templates.get('t1'))?.exercises).toEqual(exercises)
  })
})
