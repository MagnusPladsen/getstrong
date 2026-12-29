import type { GetStrongDb } from '@/db/db'
import type { SetEntry, SetType } from '@/db/types'

export type ProgressMetric =
  | 'topWeight'
  | 'estimatedOneRepMax'
  | 'volume'
  | 'maxReps'
  | 'totalReps'
  | 'longestTime'
  | 'totalDistance'
  | 'leastAssistance'

export interface ProgressPoint {
  date: number
  value: number
}

export interface SessionSets {
  date: number
  sets: SetEntry[]
}

const METRICS_BY_SET_TYPE: Record<SetType, ProgressMetric[]> = {
  weight_reps: ['topWeight', 'estimatedOneRepMax', 'volume'],
  bodyweight_reps: ['maxReps', 'totalReps'],
  time: ['longestTime'],
  distance_time: ['totalDistance', 'longestTime'],
  weight_distance: ['topWeight', 'totalDistance'],
}

const ASSISTED_METRICS: ProgressMetric[] = ['leastAssistance', 'maxReps', 'totalReps']

export const LOWER_IS_BETTER: ReadonlySet<ProgressMetric> = new Set(['leastAssistance'])

export function metricsForSetType(setType: SetType): ProgressMetric[] {
  return METRICS_BY_SET_TYPE[setType]
}

export function metricsForExercise(exercise: { setType: SetType; isAssisted?: boolean }): ProgressMetric[] {
  return exercise.isAssisted ? ASSISTED_METRICS : metricsForSetType(exercise.setType)
}

function minOf(values: number[]): number {
  return values.length === 0 ? 0 : Math.min(...values)
}

export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (reps <= 0 || weightKg <= 0) return 0
  if (reps === 1) return weightKg
  return weightKg * (1 + reps / 30)
}

function groupBy<T>(items: T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  return groups
}

function maxOf(values: number[]): number {
  return values.reduce((best, value) => Math.max(best, value), 0)
}

function sumOf(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

export function metricValue(sets: SetEntry[], metric: ProgressMetric): number {
  switch (metric) {
    case 'topWeight':
      return maxOf(sets.map((set) => set.weightKg ?? 0))
    case 'estimatedOneRepMax':
      return maxOf(sets.map((set) => estimateOneRepMax(set.weightKg ?? 0, set.reps ?? 0)))
    case 'volume':
      return sumOf(sets.map((set) => (set.weightKg ?? 0) * (set.reps ?? 0)))
    case 'maxReps':
      return maxOf(sets.map((set) => set.reps ?? 0))
    case 'totalReps':
      return sumOf(sets.map((set) => set.reps ?? 0))
    case 'longestTime':
      return maxOf(sets.map((set) => set.durationSec ?? 0))
    case 'totalDistance':
      return sumOf(sets.map((set) => set.distanceM ?? 0))
    case 'leastAssistance':
      return minOf(sets.filter((set) => (set.reps ?? 0) > 0).map((set) => set.weightKg ?? 0))
  }
}

export function buildProgressSeries(history: SessionSets[], metric: ProgressMetric): ProgressPoint[] {
  return history
    .map(({ date, sets }) => ({ date, value: metricValue(sets, metric) }))
    .filter((point) => point.value > 0)
}

export interface ExerciseSession {
  sessionId: string
  name: string
  date: number
  sets: SetEntry[]
}

export async function listExerciseSessions(db: GetStrongDb, exerciseId: string): Promise<ExerciseSession[]> {
  const doneSets = (await db.sets.where('exerciseId').equals(exerciseId).toArray()).filter((set) => set.done && set.kind !== 'warmup')
  const setsBySession = groupBy(doneSets, (set) => set.sessionId)
  const sessions = await db.sessions.bulkGet([...setsBySession.keys()])
  return sessions
    .filter((session) => session !== undefined && session.endedAt !== undefined)
    .map((session) => ({
      sessionId: session!.id,
      name: session!.name,
      date: session!.startedAt,
      sets: (setsBySession.get(session!.id) ?? []).sort((first, second) => first.order - second.order),
    }))
    .sort((first, second) => first.date - second.date)
}

export async function loadExerciseHistory(db: GetStrongDb, exerciseId: string): Promise<SessionSets[]> {
  const sessions = await listExerciseSessions(db, exerciseId)
  return sessions.map(({ date, sets }) => ({ date, sets }))
}

export interface TrainedExercise {
  exerciseId: string
  sessionCount: number
  lastDate: number
}

export async function listTrainedExercises(db: GetStrongDb): Promise<TrainedExercise[]> {
  // Read each table in one request and filter in memory: a Dexie filter() walks the table row by row, far slower on a long history.
  const finished = (await db.sessions.toArray()).filter((session) => session.endedAt !== undefined)
  const dateBySession = new Map(finished.map((session) => [session.id, session.startedAt]))
  const doneSets = (await db.sets.toArray()).filter((set) => set.done && dateBySession.has(set.sessionId))
  const byExercise = groupBy(doneSets, (set) => set.exerciseId)
  return [...byExercise.entries()]
    .map(([exerciseId, sets]) => {
      const sessionIds = new Set(sets.map((set) => set.sessionId))
      const lastDate = Math.max(...[...sessionIds].map((sessionId) => dateBySession.get(sessionId) ?? 0))
      return { exerciseId, sessionCount: sessionIds.size, lastDate }
    })
    .sort((first, second) => second.lastDate - first.lastDate)
}
