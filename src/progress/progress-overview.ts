import type { GetStrongDb } from '@/db/db'
import type { Exercise, SetEntry } from '@/db/types'
import type { WeightUnit } from '@/lib/units'
import { isWorkingSet } from '@/session/session-repo'
import { getSetting } from '@/settings/settings-repo'
import { DEFAULT_WEEKLY_GOAL, WEEKLY_GOAL_KEY } from '@/xp/load-xp'
import { CAPS, isCompletedSet } from '@/xp/xp-engine'
import { getPinnedLiftIds } from './pinned-lifts'
import { metricValue, type ProgressPoint, type TrainedExercise } from './progress-data'
import {
  bucketStart,
  buildBuckets,
  isInWindow,
  localDayKey,
  periodFor,
  summarize,
  type SessionTotals,
  type StatsBucket,
  type StatsPeriod,
  type StatsRange,
  type StatsSummary,
} from './stats'
import { countMuscleSets, type MuscleSetCount } from './weekly-muscle-sets'

const TOP_LIFT_COUNT = 3
const MIN_POINTS_FOR_TREND = 2
const WEEK_MS = 7 * 86_400_000
/** Below this many finished workouts there is nothing to compare yet, so the page explains instead of charting. */
export const MIN_WORKOUTS_FOR_TRENDS = 3

/** Everything the Progress page shows about training, read once and shared by its tabs. */
export interface ProgressHistory {
  /** Finished workouts, oldest first. */
  sessions: (SessionTotals & { id: string })[]
  /** Done sets of finished workouts. */
  sets: SetEntry[]
  exerciseById: Map<string, Exercise>
  /** When the history was read: "now" for every period worked out from it. */
  loadedAt: number
  pinnedIds: string[]
  weeklyGoal: number
  unit: WeightUnit
}

export type TrainingHistory = Pick<ProgressHistory, 'sessions' | 'sets' | 'exerciseById' | 'loadedAt'>
export type ProgressSettings = Pick<ProgressHistory, 'pinnedIds' | 'weeklyGoal' | 'unit'>

/** The settings the page needs, read apart from the workouts so that pinning a lift does not read the history again. */
export async function loadProgressSettings(db: GetStrongDb): Promise<ProgressSettings> {
  return {
    pinnedIds: await getPinnedLiftIds(db),
    weeklyGoal: await getSetting<number>(db, WEEKLY_GOAL_KEY, DEFAULT_WEEKLY_GOAL),
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
  }
}

/** Reads the sessions and sets tables once each: every card on the page is worked out from this in memory. */
export async function loadTrainingHistory(db: GetStrongDb): Promise<TrainingHistory> {
  const finished = (await db.sessions.toArray()).filter((session) => session.endedAt !== undefined)
  const finishedIds = new Set(finished.map((session) => session.id))
  const sets = (await db.sets.toArray()).filter((set) => set.done && finishedIds.has(set.sessionId))
  const exercises = await db.exercises.bulkGet([...new Set(sets.map((set) => set.exerciseId))])
  const exerciseById = new Map(exercises.flatMap((exercise) => (exercise ? [[exercise.id, exercise] as const] : [])))
  const volumeBySession = new Map<string, number>()
  for (const set of sets) {
    if (!isWorkingSet(set) || exerciseById.get(set.exerciseId)?.setType !== 'weight_reps') continue
    volumeBySession.set(set.sessionId, (volumeBySession.get(set.sessionId) ?? 0) + (set.weightKg ?? 0) * (set.reps ?? 0))
  }
  return {
    sessions: finished
      .map((session) => ({
        id: session.id,
        startedAt: session.startedAt,
        volumeKg: volumeBySession.get(session.id) ?? 0,
        minutes: Math.round(((session.endedAt ?? session.startedAt) - session.startedAt) / 60_000),
      }))
      .sort((first, second) => first.startedAt - second.startedAt),
    sets,
    exerciseById,
    loadedAt: Date.now(),
  }
}

export function isChartableLift(exercise: Exercise | undefined): exercise is Exercise {
  return exercise?.setType === 'weight_reps' && !exercise.isAssisted
}

function startBySession(history: ProgressHistory): Map<string, number> {
  return new Map(history.sessions.map((session) => [session.id, session.startedAt]))
}

/** Every exercise with a done set, most recently trained first. */
export function listTrained(history: ProgressHistory): TrainedExercise[] {
  const starts = startBySession(history)
  const sessionsByExercise = new Map<string, Set<string>>()
  for (const set of history.sets) {
    const sessionIds = sessionsByExercise.get(set.exerciseId)
    if (sessionIds) sessionIds.add(set.sessionId)
    else sessionsByExercise.set(set.exerciseId, new Set([set.sessionId]))
  }
  return [...sessionsByExercise]
    .map(([exerciseId, sessionIds]) => ({
      exerciseId,
      sessionCount: sessionIds.size,
      lastDate: Math.max(...[...sessionIds].map((sessionId) => starts.get(sessionId) ?? 0)),
    }))
    .sort((first, second) => second.lastDate - first.lastDate)
}

/** Estimated one rep max per workout for each lift, oldest first. */
export function buildLiftSeries(history: ProgressHistory): Map<string, ProgressPoint[]> {
  const starts = startBySession(history)
  const setsByLiftAndSession = new Map<string, Map<string, SetEntry[]>>()
  for (const set of history.sets) {
    if (!isWorkingSet(set) || !isChartableLift(history.exerciseById.get(set.exerciseId))) continue
    const bySession = setsByLiftAndSession.get(set.exerciseId) ?? new Map<string, SetEntry[]>()
    bySession.set(set.sessionId, [...(bySession.get(set.sessionId) ?? []), set])
    setsByLiftAndSession.set(set.exerciseId, bySession)
  }
  return new Map(
    [...setsByLiftAndSession].map(([exerciseId, bySession]) => [
      exerciseId,
      [...bySession]
        .map(([sessionId, sets]) => ({ date: starts.get(sessionId) ?? 0, value: metricValue(sets, 'estimatedOneRepMax') }))
        .filter((point) => point.value > 0)
        .sort((first, second) => first.date - second.date),
    ]),
  )
}

/** How one lift moved over a period. */
export interface LiftTrend {
  exercise: Exercise
  /** The last workout before the period (when there is one) and every workout in it. */
  points: ProgressPoint[]
  /** The newest estimated one rep max, in or before the period. */
  latestKg: number
  /** Newest value minus the value going into the period; undefined when the lift was not trained in it or has nothing to compare with. */
  changeKg?: number
}

/** A series cut to a period: the last value before it (when there is one), then every value in it. */
export interface Trend {
  points: ProgressPoint[]
  /** The newest value, in or before the period. */
  latest: number
  /** Newest value minus the value going into the period; undefined when the period has no value or nothing to compare with. */
  change?: number
}

export function trendOver(series: ProgressPoint[], from: number): Trend {
  const inPeriod = series.filter((point) => point.date >= from)
  const before = series.filter((point) => point.date < from).at(-1)
  const points = before ? [before, ...inPeriod] : inPeriod
  const hasChange = inPeriod.length > 0 && points.length >= MIN_POINTS_FOR_TREND
  return { points, latest: series.at(-1)?.value ?? 0, change: hasChange ? points[points.length - 1].value - points[0].value : undefined }
}

export function buildLiftTrend(exercise: Exercise, series: ProgressPoint[], from: number): LiftTrend {
  const trend = trendOver(series, from)
  return { exercise, points: trend.points, latestKg: trend.latest, changeKg: trend.change }
}

/** Pinned lifts in pin order. */
export function pinnedLiftTrends(history: ProgressHistory, series: Map<string, ProgressPoint[]>, from: number): LiftTrend[] {
  return history.pinnedIds.flatMap((exerciseId) => {
    const exercise = history.exerciseById.get(exerciseId)
    const points = series.get(exerciseId)
    return isChartableLift(exercise) && points ? [buildLiftTrend(exercise, points, from)] : []
  })
}

/** Without pins: the lifts trained most in the period that have something to compare. */
function mostTrainedLiftTrends(history: ProgressHistory, series: Map<string, ProgressPoint[]>, from: number): LiftTrend[] {
  return [...series]
    .flatMap(([exerciseId, points]) => {
      const exercise = history.exerciseById.get(exerciseId)
      return exercise ? [buildLiftTrend(exercise, points, from)] : []
    })
    .filter((trend) => trend.changeKg !== undefined)
    .sort((first, second) => second.points.length - first.points.length)
    .slice(0, TOP_LIFT_COUNT)
}

/** Signed change against the period before; undefined when that period has nothing to compare with. */
export interface Change {
  difference: number
  /** Share of the earlier value, so 0.12 is 12% more. */
  ratio: number
}

function changeFrom(current: number, previous: number): Change | undefined {
  return previous > 0 ? { difference: current - previous, ratio: (current - previous) / previous } : undefined
}

export interface ChartBucket extends StatsBucket {
  /** False for the bars of the period before, shown greyed for comparison. */
  isInPeriod: boolean
}

export interface ProgressOverview {
  period: StatsPeriod
  summary: StatsSummary
  changes: { workouts?: Change; volumeKg?: Change; minutes?: Change }
  /** The period before (as far back as there are workouts), then the chosen period. */
  buckets: ChartBucket[]
  lifts: { isPinned: boolean; trends: LiftTrend[] }
  /** Working sets per muscle, as a weekly average over the period. */
  muscles: MuscleSetCount[]
  /** This week's workouts that count toward the weekly goal: the same count as Home, Profile and the streak. */
  thisWeekWorkouts: number
  /** This week's finished workouts that were too short to count: in the chart, but not in the goal. */
  thisWeekShortWorkouts: number
  trainedDays: Set<string>
  totalWorkouts: number
}

/** Averages over the weeks trained so far when the first workout is newer than the period, so a new start is not watered down. */
function averagePerWeek(counts: MuscleSetCount[], period: StatsPeriod, earliest: number): MuscleSetCount[] {
  const weeks = Math.max(1, (period.to - Math.max(period.from, bucketStart(earliest, 'week'))) / WEEK_MS)
  return counts.map((count) => ({ muscle: count.muscle, sets: count.sets / weeks }))
}

/**
 * Workouts since `from` that count toward the weekly goal. A workout counts from three completed sets, the rule
 * the XP profile and the streak use, so this card never disagrees with Home and Profile. The chart below it
 * still shows every finished workout.
 */
function countGoalWorkouts(history: ProgressHistory, from: number): { counted: number; short: number } {
  const recentIds = new Set(history.sessions.filter((session) => session.startedAt >= from).map((session) => session.id))
  const setsBySession = new Map<string, number>()
  for (const set of history.sets) {
    if (!recentIds.has(set.sessionId) || !isCompletedSet(set) || !history.exerciseById.has(set.exerciseId)) continue
    setsBySession.set(set.sessionId, (setsBySession.get(set.sessionId) ?? 0) + 1)
  }
  const counted = [...setsBySession.values()].filter((count) => count >= CAPS.minSetsToCount).length
  return { counted, short: recentIds.size - counted }
}

/** Works out the whole Overview tab for one range from the history already in memory. */
export function buildOverview(history: ProgressHistory, range: StatsRange, now: number = history.loadedAt): ProgressOverview {
  const { sessions } = history
  const earliest = sessions[0]?.startedAt ?? now
  const period = periodFor(range, now, earliest)
  const inPeriod = sessions.filter((session) => isInWindow(session.startedAt, period))
  const summary = summarize(inPeriod)
  const previous = period.previous
  const before = previous ? summarize(sessions.filter((session) => isInWindow(session.startedAt, previous))) : undefined
  // The chart never starts before the first workout: empty bars there would read as weeks skipped.
  const chartFrom = Math.max(previous?.from ?? period.from, bucketStart(earliest, period.bucket))
  const periodStart = bucketStart(period.from, period.bucket)
  const sessionIds = new Set(inPeriod.map((session) => session.id))
  const series = buildLiftSeries(history)
  const pinned = pinnedLiftTrends(history, series, period.from)
  const weekStart = bucketStart(now, 'week')
  const goalWorkouts = countGoalWorkouts(history, weekStart)
  return {
    period,
    summary,
    changes: before
      ? {
          workouts: changeFrom(summary.workouts, before.workouts),
          volumeKg: changeFrom(summary.volumeKg, before.volumeKg),
          minutes: changeFrom(summary.minutes, before.minutes),
        }
      : {},
    buckets: buildBuckets(sessions, chartFrom, now, period.bucket).map((bucket) => ({ ...bucket, isInPeriod: bucket.start >= periodStart })),
    lifts: pinned.length > 0 ? { isPinned: true, trends: pinned } : { isPinned: false, trends: mostTrainedLiftTrends(history, series, period.from) },
    muscles: averagePerWeek(countMuscleSets(history.sets.filter((set) => sessionIds.has(set.sessionId)), history.exerciseById), period, earliest),
    thisWeekWorkouts: goalWorkouts.counted,
    thisWeekShortWorkouts: goalWorkouts.short,
    trainedDays: new Set(sessions.map((session) => localDayKey(session.startedAt))),
    totalWorkouts: sessions.length,
  }
}
