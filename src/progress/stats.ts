import type { Exercise, MuscleGroup, SetEntry } from '@/db/types'
import { t } from '@/i18n/translate'
import type { FinishedSessionSummary } from '@/session/session-repo'
import { startOfWeek } from './weekly-muscle-sets'

export const STATS_RANGES = ['4w', '3m', '1y', 'all'] as const
export type StatsRange = (typeof STATS_RANGES)[number]

export function statsRangeLabel(range: StatsRange): string {
  return t(`progress.stats.ranges.${range}`)
}

const DAY_MS = 86_400_000
const RANGE_DAYS: Record<StatsRange, number> = { '4w': 28, '3m': 91, '1y': 365, all: Number.POSITIVE_INFINITY }
const MAX_WEEKLY_BUCKETS = 26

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

export function rangeStart(range: StatsRange, now: number, earliest: number): number {
  const days = RANGE_DAYS[range]
  return Number.isFinite(days) ? startOfWeek(now - days * DAY_MS) : startOfWeek(earliest)
}

function startOfMonth(timestamp: number): number {
  const date = new Date(timestamp)
  return new Date(date.getFullYear(), date.getMonth(), 1).getTime()
}

function nextBucketStart(start: number, isMonthly: boolean): number {
  if (!isMonthly) return startOfWeek(start + 8 * DAY_MS)
  const date = new Date(start)
  return new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime()
}

export function buildBuckets(sessions: FinishedSessionSummary[], from: number, now: number): StatsBucket[] {
  const isMonthly = (now - from) / (7 * DAY_MS) > MAX_WEEKLY_BUCKETS
  const toBucket = isMonthly ? startOfMonth : startOfWeek
  const buckets = new Map<number, StatsBucket>()
  for (let start = toBucket(from); start <= now; start = nextBucketStart(start, isMonthly)) {
    buckets.set(start, { start, workouts: 0, volumeKg: 0, minutes: 0 })
  }
  for (const summary of sessions) {
    const bucket = buckets.get(toBucket(summary.session.startedAt))
    if (!bucket) continue
    bucket.workouts += 1
    bucket.volumeKg += summary.volumeKg
    bucket.minutes += Math.round(summary.durationMs / 60_000)
  }
  return [...buckets.values()]
}

export function summarize(buckets: StatsBucket[]): StatsSummary {
  const workouts = buckets.reduce((sum, bucket) => sum + bucket.workouts, 0)
  const minutes = buckets.reduce((sum, bucket) => sum + bucket.minutes, 0)
  const volumeKg = buckets.reduce((sum, bucket) => sum + bucket.volumeKg, 0)
  return { workouts, volumeKg, minutes, averageMinutes: workouts === 0 ? 0 : Math.round(minutes / workouts) }
}

export function countSetsByGroup(sets: SetEntry[], exercises: Map<string, Exercise>): { group: MuscleGroup; sets: number }[] {
  const totals = new Map<MuscleGroup, number>()
  for (const set of sets) {
    const group = exercises.get(set.exerciseId)?.group
    if (!set.done || set.kind === 'warmup' || !group) continue
    totals.set(group, (totals.get(group) ?? 0) + 1)
  }
  return [...totals].map(([group, count]) => ({ group, sets: count })).sort((a, b) => b.sets - a.sets)
}

export function localDayKey(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

export const CONSISTENCY_WEEKS = 16
const DAYS_PER_WEEK = 7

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
