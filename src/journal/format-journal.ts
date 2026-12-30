import type { JournalEntry } from '@/db/types'
import { intlLocale, t } from '@/i18n/translate'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { totalProtein } from '@/nutrition/protein'
import { dateFormat } from '@/progress/intl-cache'

export function formatJournalDay(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  const dayFormat = dateFormat({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
  return dayFormat.format(new Date(year, month - 1, day)).replace(',', '')
}

export function summarizeJournalEntry(entry: JournalEntry, unit: WeightUnit): string {
  const parts = [
    entry.mood !== undefined && t('journal.summary.mood', { value: entry.mood }),
    entry.energy !== undefined && t('journal.summary.energy', { value: entry.energy }),
    entry.sleepHours !== undefined && t('journal.summary.sleep', { value: entry.sleepHours }),
    entry.bodyweightKg !== undefined && `${kgToDisplay(entry.bodyweightKg, unit).toLocaleString(intlLocale())} ${unit}`,
    entry.foods?.length && t('journal.summary.protein', { grams: totalProtein(entry.foods) }),
  ].filter((part): part is string => typeof part === 'string')
  return parts.length > 0 ? parts.join(' · ') : entry.notes
}

/** True when the day has more than food logs: scores, measurements or notes. */
export function hasNoteContent(entry: JournalEntry): boolean {
  const values = [entry.mood, entry.energy, entry.sleepHours, entry.bodyweightKg, entry.bodyFatPercent, entry.measurementsCm]
  return entry.notes.trim() !== '' || values.some((value) => value !== undefined)
}
