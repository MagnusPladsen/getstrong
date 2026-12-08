import type { GetStrongDb } from '@/db/db'
import type { JournalEntry } from '@/db/types'

export type JournalDraft = Omit<JournalEntry, 'updatedAt'>

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function toDateKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function isDateKey(value: string): boolean {
  if (!DATE_KEY_PATTERN.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  return toDateKey(new Date(year, month - 1, day)) === value
}

export function isEmptyDraft(draft: JournalDraft): boolean {
  const hasValue = [draft.mood, draft.energy, draft.sleepHours, draft.bodyweightKg].some((value) => value !== undefined)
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
  await db.journal.put({ ...draft, notes: draft.notes.trim(), updatedAt: now })
}

export function deleteJournalEntry(db: GetStrongDb, date: string): Promise<void> {
  return db.journal.delete(date)
}

export async function listJournalEntries(db: GetStrongDb): Promise<JournalEntry[]> {
  return (await db.journal.orderBy('date').reverse().toArray())
}
