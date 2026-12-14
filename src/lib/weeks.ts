import { intlLocale } from '@/i18n/translate'
import { toDateKey } from './dates'

const DAYS_PER_WEEK = 7

function fromDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function addDays(dateKey: string, days: number): string {
  const date = fromDateKey(dateKey)
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

/** The Monday that starts the week containing this day, as a date key. */
export function weekStartKey(dateKey: string): string {
  const daysSinceMonday = (fromDateKey(dateKey).getDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK
  return addDays(dateKey, -daysSinceMonday)
}

export function shiftWeek(weekStart: string, weeks: number): string {
  return addDays(weekStart, weeks * DAYS_PER_WEEK)
}

export function weekDayKeys(weekStart: string): string[] {
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => addDays(weekStart, index))
}

/** "7–13 Dec", or "28 Dec – 3 Jan" across months. */
export function formatWeekRange(weekStart: string): string {
  const first = fromDateKey(weekStart)
  const last = fromDateKey(addDays(weekStart, DAYS_PER_WEEK - 1))
  return new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short' }).formatRange(first, last)
}
