import { toDateKey } from '@/lib/dates'

export interface MonthCursor {
  year: number
  month: number
}

const DAYS_PER_WEEK = 7

export function monthOf(timestamp: number): MonthCursor {
  const date = new Date(timestamp)
  return { year: date.getFullYear(), month: date.getMonth() }
}

export function shiftMonth({ year, month }: MonthCursor, delta: number): MonthCursor {
  const date = new Date(year, month + delta, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

export function compareMonths(first: MonthCursor, second: MonthCursor): number {
  return first.year - second.year || first.month - second.month
}

/** Day keys for a Monday-first month grid; null pads the days before the 1st and after the last day. */
export function buildMonthGrid({ year, month }: MonthCursor): (string | null)[] {
  const leadingBlanks = (new Date(year, month, 1).getDay() + 6) % DAYS_PER_WEEK
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const days = Array.from({ length: daysInMonth }, (_, index) => toDateKey(new Date(year, month, index + 1)))
  const cells = [...Array<null>(leadingBlanks).fill(null), ...days]
  const trailingBlanks = (DAYS_PER_WEEK - (cells.length % DAYS_PER_WEEK)) % DAYS_PER_WEEK
  return [...cells, ...Array<null>(trailingBlanks).fill(null)]
}
