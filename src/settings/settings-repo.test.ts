import Dexie from 'dexie'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createDb, type GetStrongDb } from '@/db/db'
import { getSetting, setSetting } from './settings-repo'

let db: GetStrongDb

beforeEach(() => {
  db = createDb(`settings-test-${crypto.randomUUID()}`)
})

afterEach(async () => {
  const name = db.name
  db.close()
  await Dexie.delete(name)
})

it('returns the fallback until a value is set', async () => {
  expect(await getSetting(db, 'unit', 'kg')).toBe('kg')
  await setSetting(db, 'unit', 'lb')
  expect(await getSetting(db, 'unit', 'kg')).toBe('lb')
})

it('overwrites an existing value', async () => {
  await setSetting(db, 'restDefaultSec', 60)
  await setSetting(db, 'restDefaultSec', 120)
  expect(await getSetting(db, 'restDefaultSec', 90)).toBe(120)
})
