import { t } from '@/i18n/translate'
import { startOfWeek } from './weekly-muscle-sets'

export const STATS_RANGES = ['1w', '4w', '3m', '1y', 'all'] as const
export type StatsRange = (typeof STATS_RANGES)[number]
/** Four weeks: enough workouts to compare for someone training three times a week, and recent enough to act on. */
export const DEFAULT_STATS_RANGE: StatsRange = '4w'

export function statsRangeLabel(range: StatsRange): string {
  return t(`progress.stats.ranges.${range}`)
}

const DAY_MS = 86_400_000
const DAYS_PER_WEEK = 7
const MAX_WEEKLY_BUCKETS = 26
const MONTHS_PER_YEAR = 12
/** Whole weeks before the current one that each range covers. */
const EARLIER_WEEKS: Partial<Record<StatsRange, number>> = { '4w': 3, '3m': 12 }

export type BucketSize = 'day' | 'week' | 'month'

export interface TimeWindow {
  from: number
  to: number
}

/** The chosen range up to now, and the window of the same length right before it to compare with. */
export interface StatsPeriod extends TimeWindow {
  previous?: TimeWindow
  bucket: BucketSize
}

/** What one workout adds to the totals. */
export interface SessionTotals {
  startedAt: number
  volumeKg: number
  minutes: number
}

export interface StatsBucket {
  start: number
  workouts: number
  volumeKg: number
  minutes: number
}

export interface StatsSummary {
  workouts: number
  volumeKg: number
  minutes: number
  averageMinutes: number
}

function shiftDays(timestamp: number, days: number): number {
  const date = new Date(timestamp)
  date.setDate(date.getDate() + days)
  return date.getTime()
}

function shiftMonths(timestamp: number, months: number): number {
  const date = new Date(timestamp)
  date.setMonth(date.getMonth() + months)
  return date.getTime()
}

function startOfDay(timestamp: number): number {
  const date = new Date(timestamp)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function startOfMonth(timestamp: number): number {
  const date = new Date(timestamp)
  return new Date(date.getFullYear(), date.getMonth(), 1).getTime()
}

const BUCKET_START: Record<BucketSize, (timestamp: number) => number> = { day: startOfDay, week: startOfWeek, month: startOfMonth }

/** The start of the day, week or month a moment falls in. */
export function bucketStart(timestamp: number, size: BucketSize): number {
  return BUCKET_START[size](timestamp)
}

function nextBucketStart(start: number, size: BucketSize): number {
  if (size === 'month') return shiftMonths(start, 1)
  return shiftDays(start, size === 'week' ? DAYS_PER_WEEK : 1)
}

/**
 * Ranges follow the calendar so the last bar is always the week (or day, or month) you are in. The window to
 * compare with is the same one moved back a whole number of weeks, so it stops at the same weekday and hour.
 */
export function periodFor(range: StatsRange, now: number, earliest: number): StatsPeriod {
  if (range === '1w') {
    const from = startOfWeek(now)
    return { from, to: now, bucket: 'day', previous: { from: shiftDays(from, -DAYS_PER_WEEK), to: shiftDays(now, -DAYS_PER_WEEK) } }
  }
  if (range === '1y') {
    const from = shiftMonths(startOfMonth(now), 1 - MONTHS_PER_YEAR)
    return { from, to: now, bucket: 'month', previous: { from: shiftMonths(from, -MONTHS_PER_YEAR), to: shiftMonths(now, -MONTHS_PER_YEAR) } }
  }
  const earlierWeeks = EARLIER_WEEKS[range]
  if (earlierWeeks !== undefined) {
    const days = (earlierWeeks + 1) * DAYS_PER_WEEK
    const from = shiftDays(startOfWeek(now), -earlierWeeks * DAYS_PER_WEEK)
    return { from, to: now, bucket: 'week', previous: { from: shiftDays(from, -days), to: shiftDays(now, -days) } }
  }
  const isMonthly = (now - earliest) / (DAYS_PER_WEEK * DAY_MS) > MAX_WEEKLY_BUCKETS
  const bucket = isMonthly ? 'month' : 'week'
  return { from: bucketStart(Math.min(earliest, now), bucket), to: now, bucket }
}

export function isInWindow(timestamp: number, window: TimeWindow): boolean {
  return timestamp >= window.from && timestamp <= window.to
}

/** One bucket per day, week or month from `from` to `to`, empty ones included. */
export function buildBuckets(sessions: SessionTotals[], from: number, to: number, size: BucketSize): StatsBucket[] {
  const buckets = new Map<number, StatsBucket>()
  for (let start = bucketStart(from, size); start <= to; start = nextBucketStart(start, size)) {
    buckets.set(start, { start, workouts: 0, volumeKg: 0, minutes: 0 })
  }
  for (const session of sessions) {
    const bucket = buckets.get(bucketStart(session.startedAt, size))
    if (!bucket) continue
    bucket.workouts += 1
    bucket.volumeKg += session.volumeKg
    bucket.minutes += session.minutes
  }
  return [...buckets.values()]
}

export function summarize(totals: { workouts?: number; volumeKg: number; minutes: number }[]): StatsSummary {
  const workouts = totals.reduce((sum, entry) => sum + (entry.workouts ?? 1), 0)
  const minutes = totals.reduce((sum, entry) => sum + entry.minutes, 0)
  const volumeKg = totals.reduce((sum, entry) => sum + entry.volumeKg, 0)
  return { workouts, volumeKg, minutes, averageMinutes: workouts === 0 ? 0 : Math.round(minutes / workouts) }
}

export function localDayKey(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

export const CONSISTENCY_WEEKS = 16

export function buildConsistencyWeeks(now: number): number[][] {
  const firstMonday = startOfWeek(now) - (CONSISTENCY_WEEKS - 1) * DAYS_PER_WEEK * DAY_MS
  return Array.from({ length: CONSISTENCY_WEEKS }, (_, week) =>
    Array.from({ length: DAYS_PER_WEEK }, (_, day) => firstMonday + (week * DAYS_PER_WEEK + day) * DAY_MS + DAY_MS / 2),
  )
}

export function countWeekStreak(trainedDays: Set<string>, now: number): number {
  let streak = 0
  for (const [index, week] of buildConsistencyWeeks(now).reverse().entries()) {
    const hasTrained = week.some((day) => trainedDays.has(localDayKey(day)))
    if (hasTrained) streak += 1
    else if (index > 0) break
  }
  return streak
}
