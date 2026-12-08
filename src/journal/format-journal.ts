import type { JournalEntry } from '@/db/types'
import { kgToDisplay, type WeightUnit } from '@/lib/units'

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
  ].filter((part): part is string => typeof part === 'string')
  return parts.length > 0 ? parts.join(' · ') : entry.notes
}
