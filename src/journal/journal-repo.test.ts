import { createDb, newId, type GetStrongDb } from '@/db/db'
import {
  getJournalEntry,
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
