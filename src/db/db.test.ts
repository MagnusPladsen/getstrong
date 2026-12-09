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

describe('version 4 upgrade', () => {
  it('should move an existing default template and its sessions onto the shared default id', async () => {
    const name = 'db-test-default-ids'
    const old = new Dexie(name)
    old.version(3).stores({ templates: 'id, name, archived', sessions: 'id, startedAt, endedAt', outbox: '[tableName+recordKey], at', syncState: 'key' })
    await old.table('templates').add({ id: 'random-1', name: 'Push Day (Beginner)', isDefault: true, archived: false, exercises: [], updatedAt: 1 })
    await old.table('sessions').add({ id: 's1', name: 'Push Day (Beginner)', templateId: 'random-1', startedAt: 1, comment: '' })
    old.close()
    openDb = createDb(name)
    await openDb.open()
    expect([(await openDb.templates.toArray()).map((template) => template.id), (await openDb.sessions.get('s1'))?.templateId]).toEqual([
      ['default-push-day-beginner'],
      'default-push-day-beginner',
    ])
  })
})
