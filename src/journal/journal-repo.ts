import type { GetStrongDb } from '@/db/db'
import type { JournalEntry } from '@/db/types'
import { toDateKey } from '@/lib/dates'

export type JournalDraft = Omit<JournalEntry, 'updatedAt'>

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function isDateKey(value: string): boolean {
  if (!DATE_KEY_PATTERN.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  return toDateKey(new Date(year, month - 1, day)) === value
}

function withoutEmptyMeasurements(draft: JournalDraft): JournalDraft {
  const { measurementsCm, ...rest } = draft
  const entries = Object.entries(measurementsCm ?? {}).filter(([, value]) => value !== undefined)
  return entries.length > 0 ? { ...rest, measurementsCm: Object.fromEntries(entries) } : rest
}

export function isEmptyDraft(draft: JournalDraft): boolean {
  const values = [draft.mood, draft.energy, draft.sleepHours, draft.bodyweightKg, draft.bodyFatPercent]
  const hasValue = values.some((value) => value !== undefined) || withoutEmptyMeasurements(draft).measurementsCm !== undefined
  return !hasValue && draft.notes.trim() === ''
}

export function getJournalEntry(db: GetStrongDb, date: string): Promise<JournalEntry | undefined> {
  return db.journal.get(date)
}

export async function saveJournalEntry(db: GetStrongDb, draft: JournalDraft, now: number = Date.now()): Promise<void> {
  if (isEmptyDraft(draft)) {
    await db.journal.delete(draft.date)
    return
  }
  await db.journal.put({ ...withoutEmptyMeasurements(draft), notes: draft.notes.trim(), updatedAt: now })
}

export function deleteJournalEntry(db: GetStrongDb, date: string): Promise<void> {
  return db.journal.delete(date)
}

export async function listJournalEntries(db: GetStrongDb): Promise<JournalEntry[]> {
  return (await db.journal.orderBy('date').reverse().toArray())
}
