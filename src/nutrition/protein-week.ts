import type { JournalEntry } from '@/db/types'
import { weekDayKeys } from '@/lib/weeks'
import { totalProtein } from './protein'

export interface ProteinDay {
  date: string
  grams: number
  isUpcoming: boolean
}

export interface ProteinWeek {
  days: ProteinDay[]
  /** Days up to and including today; a past week counts all seven. */
  daysCounted: number
  /** Average over days with protein logged, so forgotten days don't drag it down. */
  averageGrams: number
  daysOnTarget: number
}

export function summarizeProteinWeek(entries: JournalEntry[], weekStart: string, today: string, targetGrams?: number): ProteinWeek {
  const byDate = new Map(entries.map((entry) => [entry.date, entry]))
  const days = weekDayKeys(weekStart).map((date) => ({ date, grams: totalProtein(byDate.get(date)?.foods), isUpcoming: date > today }))
  const counted = days.filter((day) => !day.isUpcoming)
  const logged = counted.filter((day) => day.grams > 0)
  const total = logged.reduce((sum, day) => sum + day.grams, 0)
  return {
    days,
    daysCounted: counted.length,
    averageGrams: logged.length === 0 ? 0 : Math.round(total / logged.length),
    daysOnTarget: targetGrams === undefined ? 0 : counted.filter((day) => day.grams >= targetGrams).length,
  }
}
