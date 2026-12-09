import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { createDb, newId, type GetStrongDb } from './db'

let openDb: GetStrongDb | undefined

afterEach(async () => {
  if (openDb) {
    const name = openDb.name
    openDb.close()
    await Dexie.delete(name)
    openDb = undefined
  }
})

describe('createDb', () => {
  it('opens with all eight data tables and the two sync tables', async () => {
    openDb = createDb('db-test-tables')
    await openDb.open()
    expect(openDb.tables.map((table) => table.name).sort()).toEqual([
      'exercises',
      'journal',
      'outbox',
      'sessionExercises',
      'sessions',
      'settings',
      'stickyNotes',
      'templates',
      'sets',
      'syncState',
    ].sort())
  })

  it('stores and reads back a row', async () => {
    openDb = createDb('db-test-roundtrip')
    await openDb.stickyNotes.put({ exerciseId: 'bench', text: 'elbows in', updatedAt: 1 })
    expect(await openDb.stickyNotes.get('bench')).toEqual({
      exerciseId: 'bench',
      text: 'elbows in',
      updatedAt: 1,
    })
  })
})

describe('newId', () => {
  it('returns unique uuids', () => {
    const first = newId()
    expect(first).toMatch(/^[0-9a-f-]{36}$/)
    expect(newId()).not.toBe(first)
  })
})
