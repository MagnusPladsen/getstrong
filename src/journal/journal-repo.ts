import type { GetStrongDb } from '@/db/db'
import { newId } from '@/db/db'
import type { FoodLog, JournalEntry } from '@/db/types'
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
  return !hasValue && draft.notes.trim() === '' && (draft.foods ?? []).length === 0
}

export function getJournalEntry(db: GetStrongDb, date: string): Promise<JournalEntry | undefined> {
  return db.journal.get(date)
}

/** Saves the note part of a day; food logs already on that day are kept. */
export async function saveJournalEntry(db: GetStrongDb, draft: JournalDraft, now: number = Date.now()): Promise<void> {
  const existing = await db.journal.get(draft.date)
  if (existing?.foods?.length) draft = { ...draft, foods: existing.foods }
  if (isEmptyDraft(draft)) {
    await db.journal.delete(draft.date)
    return
  }
  await db.journal.put({ ...withoutEmptyMeasurements(draft), notes: draft.notes.trim(), updatedAt: now })
}

export function deleteJournalEntry(db: GetStrongDb, date: string): Promise<void> {
  return db.journal.delete(date)
}

/** Puts back a day that was just deleted, exactly as it was. */
export async function restoreJournalEntry(db: GetStrongDb, entry: JournalEntry): Promise<void> {
  await db.journal.put(entry)
}

export async function listJournalEntries(db: GetStrongDb): Promise<JournalEntry[]> {
  return (await db.journal.orderBy('date').reverse().toArray())
}

export type FoodLogDraft = Omit<FoodLog, 'id' | 'loggedAt'>

export async function addFoodLog(db: GetStrongDb, date: string, food: FoodLogDraft, now: number = Date.now()): Promise<void> {
  await db.transaction('rw', db.journal, async () => {
    const entry = (await db.journal.get(date)) ?? { date, notes: '', updatedAt: now }
    const log: FoodLog = { ...food, id: newId(), loggedAt: now }
    await db.journal.put({ ...entry, foods: [...(entry.foods ?? []), log], updatedAt: now })
  })
}

export async function removeFoodLog(db: GetStrongDb, date: string, foodId: string, now: number = Date.now()): Promise<void> {
  await db.transaction('rw', db.journal, async () => {
    const entry = await db.journal.get(date)
    if (!entry) return
    const next: JournalEntry = { ...entry, foods: (entry.foods ?? []).filter((food) => food.id !== foodId) }
    if (next.foods?.length === 0) delete next.foods
    if (isEmptyDraft(next)) await db.journal.delete(date)
    else await db.journal.put({ ...next, updatedAt: now })
  })
}

/** Puts back a food log that was just removed, in the place it had by time. */
export async function restoreFoodLog(db: GetStrongDb, date: string, food: FoodLog, now: number = Date.now()): Promise<void> {
  await db.transaction('rw', db.journal, async () => {
    const entry = (await db.journal.get(date)) ?? { date, notes: '', updatedAt: now }
    const others = (entry.foods ?? []).filter((item) => item.id !== food.id)
    const foods = [...others, food].sort((first, second) => first.loggedAt - second.loggedAt)
    await db.journal.put({ ...entry, foods, updatedAt: now })
  })
}
