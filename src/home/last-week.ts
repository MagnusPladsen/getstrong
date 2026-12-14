import { startOfWeek } from '@/progress/weekly-muscle-sets'
import type { HighFive } from '@/social/high-fives'
import { t } from '@/i18n/translate'

const DAY_MS = 86_400_000
const RECAP_DAYS = 3

/** Last week's recap shows on Home from Monday to Wednesday. */
export function isLastWeekRecapDay(now: number): boolean {
  return now - startOfWeek(now) < RECAP_DAYS * DAY_MS
}

/** A moment inside last week, for building its recap. */
export function lastWeekMoment(now: number): number {
  return startOfWeek(now) - DAY_MS
}

/** High-fives friends gave you during last week. */
export function countLastWeekHighFives(highFives: HighFive[], now: number): number {
  const thisWeek = startOfWeek(now)
  const lastWeek = startOfWeek(lastWeekMoment(now))
  return highFives.filter((item) => !item.isMine && item.createdAt >= lastWeek && item.createdAt < thisWeek).length
}

export function formatHighFiveNote(count: number): string | undefined {
  if (count === 0) return undefined
  return t('home.lastWeek.highFives', { count })
}
