import { createDb, newId, type GetStrongDb } from '@/db/db'
import {
  addFoodLog,
  deleteJournalEntry,
  restoreFoodLog,
  restoreJournalEntry,
  getJournalEntry,
  removeFoodLog,
  isDateKey,
  listJournalEntries,
  saveJournalEntry,
} from './journal-repo'
import { toDateKey } from '@/lib/dates'

let db: GetStrongDb

beforeEach(() => {
  db = createDb(`journal-${newId()}`)
})

afterEach(() => db.delete())

describe('toDateKey', () => {
  it('should format a local date as YYYY-MM-DD', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('isDateKey', () => {
  it('should accept a real date and reject garbage', () => {
    expect([isDateKey('2026-12-08'), isDateKey('2026-13-45'), isDateKey('today'), isDateKey('2026-02-31')]).toEqual([
      true,
      false,
      false,
      false,
    ])
  })
})

describe('saveJournalEntry', () => {
  it('should store an entry with trimmed notes', async () => {
    await saveJournalEntry(db, { date: '2026-12-08', mood: 4, notes: '  good day ' }, 10)
    expect(await getJournalEntry(db, '2026-12-08')).toEqual({ date: '2026-12-08', mood: 4, notes: 'good day', updatedAt: 10 })
  })

  it('should delete the entry when every field is cleared', async () => {
    await saveJournalEntry(db, { date: '2026-12-08', mood: 4, notes: '' })
    await saveJournalEntry(db, { date: '2026-12-08', notes: '   ' })
    expect(await getJournalEntry(db, '2026-12-08')).toBeUndefined()
  })

  it('should keep only the measurements that have a value', async () => {
    await saveJournalEntry(db, { date: '2026-12-08', measurementsCm: { waist: 82, arm: undefined }, notes: '' }, 10)
    expect(await getJournalEntry(db, '2026-12-08')).toEqual({ date: '2026-12-08', measurementsCm: { waist: 82 }, notes: '', updatedAt: 10 })
  })

  it('should treat an entry with only empty measurements as empty', async () => {
    await saveJournalEntry(db, { date: '2026-12-08', bodyFatPercent: 18, notes: '' })
    await saveJournalEntry(db, { date: '2026-12-08', measurementsCm: { waist: undefined }, notes: '' })
    expect(await getJournalEntry(db, '2026-12-08')).toBeUndefined()
  })
})

describe('listJournalEntries', () => {
  it('should list newest first', async () => {
    await saveJournalEntry(db, { date: '2026-12-01', energy: 3, notes: '' })
    await saveJournalEntry(db, { date: '2026-12-08', energy: 5, notes: '' })
    expect((await listJournalEntries(db)).map((entry) => entry.date)).toEqual(['2026-12-08', '2026-12-01'])
  })
})

describe('food logs', () => {
  it('should create the day when food is logged on an empty day', async () => {
    await addFoodLog(db, '2026-12-09', { kind: 'protein_shake', proteinG: 25 })
    expect((await getJournalEntry(db, '2026-12-09'))?.foods).toMatchObject([{ kind: 'protein_shake', proteinG: 25 }])
  })

  it('should keep food logs when the note is saved', async () => {
    await addFoodLog(db, '2026-12-09', { kind: 'food', proteinG: 40 })
    await saveJournalEntry(db, { date: '2026-12-09', mood: 4, notes: '' })
    expect((await getJournalEntry(db, '2026-12-09'))?.foods).toHaveLength(1)
  })

  it('should delete the day when its last food log is removed and nothing else is there', async () => {
    await addFoodLog(db, '2026-12-09', { kind: 'creatine', amountG: 5 })
    const [food] = (await getJournalEntry(db, '2026-12-09'))?.foods ?? []
    await removeFoodLog(db, '2026-12-09', food.id)
    expect(await getJournalEntry(db, '2026-12-09')).toBeUndefined()
  })

  it('should keep the note when the last food log is removed', async () => {
    await saveJournalEntry(db, { date: '2026-12-09', notes: 'Leg day' })
    await addFoodLog(db, '2026-12-09', { kind: 'pre_workout' })
    const [food] = (await getJournalEntry(db, '2026-12-09'))?.foods ?? []
    await removeFoodLog(db, '2026-12-09', food.id)
    expect(await getJournalEntry(db, '2026-12-09')).toMatchObject({ notes: 'Leg day' })
  })
})

describe('undoing a delete', () => {
  it('should put a removed food log back between the others by time', async () => {
    await addFoodLog(db, '2026-12-09', { kind: 'food', name: 'Eggs', proteinG: 18 }, 100)
    await addFoodLog(db, '2026-12-09', { kind: 'food', name: 'Chicken', proteinG: 40 }, 200)
    await addFoodLog(db, '2026-12-09', { kind: 'protein_shake', proteinG: 25 }, 300)
    const chicken = (await getJournalEntry(db, '2026-12-09'))?.foods?.[1]
    if (!chicken) throw new Error('food log missing')

    await removeFoodLog(db, '2026-12-09', chicken.id)
    await restoreFoodLog(db, '2026-12-09', chicken)
    expect((await getJournalEntry(db, '2026-12-09'))?.foods?.map((food) => food.name)).toEqual(['Eggs', 'Chicken', undefined])
  })

  it('should bring the day back when its only food log is restored', async () => {
    await addFoodLog(db, '2026-12-09', { kind: 'creatine', amountG: 5 })
    const [food] = (await getJournalEntry(db, '2026-12-09'))?.foods ?? []
    await removeFoodLog(db, '2026-12-09', food.id)
    await restoreFoodLog(db, '2026-12-09', food)
    expect((await getJournalEntry(db, '2026-12-09'))?.foods).toEqual([food])
  })

  it('should not add a food log twice when Undo runs twice', async () => {
    await addFoodLog(db, '2026-12-09', { kind: 'creatine', amountG: 5 })
    const [food] = (await getJournalEntry(db, '2026-12-09'))?.foods ?? []
    await restoreFoodLog(db, '2026-12-09', food)
    expect((await getJournalEntry(db, '2026-12-09'))?.foods).toHaveLength(1)
  })

  it('should put a deleted day back exactly as it was', async () => {
    await saveJournalEntry(db, { date: '2026-12-09', notes: 'Leg day', mood: 4 }, 500)
    await addFoodLog(db, '2026-12-09', { kind: 'pre_workout' }, 600)
    const entry = await getJournalEntry(db, '2026-12-09')
    if (!entry) throw new Error('entry missing')

    await deleteJournalEntry(db, '2026-12-09')
    await restoreJournalEntry(db, entry)
    expect(await getJournalEntry(db, '2026-12-09')).toEqual(entry)
  })
})
