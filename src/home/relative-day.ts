import { formatSessionDay } from '@/history/format-session'
import { intlLocale } from '@/i18n/translate'

const DAY_MS = 86_400_000
/** Past this many days, "6 days ago" stops being easier to read than the date. */
const MAX_RELATIVE_DAYS = 6

function startOfDay(timestamp: number): number {
  const date = new Date(timestamp)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase(intlLocale()) + text.slice(1)
}

/** "Today", "Yesterday" or "3 days ago" for the past week, then a short date such as "Mon 21 Dec". */
export function formatRelativeDay(timestamp: number, now: number = Date.now()): string {
  const daysAgo = Math.round((startOfDay(now) - startOfDay(timestamp)) / DAY_MS)
  if (daysAgo < 0 || daysAgo > MAX_RELATIVE_DAYS) return formatSessionDay(timestamp)
  return capitalize(new Intl.RelativeTimeFormat(intlLocale(), { numeric: 'auto' }).format(-daysAgo, 'day'))
}
