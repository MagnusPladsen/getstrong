import type { JournalEntry } from '@/db/types'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { totalProtein } from '@/nutrition/protein'

const DAY_FORMAT = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

export function formatJournalDay(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  return DAY_FORMAT.format(new Date(year, month - 1, day)).replace(',', '')
}

export function summarizeJournalEntry(entry: JournalEntry, unit: WeightUnit): string {
  const parts = [
    entry.mood !== undefined && `Mood ${entry.mood}/5`,
    entry.energy !== undefined && `Energy ${entry.energy}/5`,
    entry.sleepHours !== undefined && `Sleep ${entry.sleepHours} h`,
    entry.bodyweightKg !== undefined && `${kgToDisplay(entry.bodyweightKg, unit)} ${unit}`,
    entry.foods?.length && `${totalProtein(entry.foods)} g protein`,
  ].filter((part): part is string => typeof part === 'string')
  return parts.length > 0 ? parts.join(' · ') : entry.notes
}

/** True when the day has more than food logs: scores, measurements or notes. */
export function hasNoteContent(entry: JournalEntry): boolean {
  const values = [entry.mood, entry.energy, entry.sleepHours, entry.bodyweightKg, entry.bodyFatPercent, entry.measurementsCm]
  return entry.notes.trim() !== '' || values.some((value) => value !== undefined)
}
