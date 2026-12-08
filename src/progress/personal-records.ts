import type { GetStrongDb } from '@/db/db'
import type { Exercise, JournalEntry, Session } from '@/db/types'
import {
  loadExerciseHistory,
  LOWER_IS_BETTER,
  metricsForExercise,
  metricValue,
  type ProgressMetric,
  type ProgressPoint,
  type SessionSets,
} from './progress-data'

export interface PersonalRecord {
  metric: ProgressMetric
  value: number
}

export function findPersonalRecords(
  history: SessionSets[],
  current: SessionSets,
  metrics: ProgressMetric[],
): PersonalRecord[] {
  const earlier = history.filter((session) => session.date < current.date)
  if (earlier.length === 0) return []
  return metrics.flatMap((metric) => {
    const value = metricValue(current.sets, metric)
    const previousValues = earlier.map((session) => metricValue(session.sets, metric))
    if (LOWER_IS_BETTER.has(metric)) {
      const previousBest = Math.min(...previousValues.filter((previous) => previous > 0))
      return value > 0 && value < previousBest ? [{ metric, value }] : []
    }
    return value > Math.max(...previousValues) ? [{ metric, value }] : []
  })
}

export interface ExerciseRecords {
  exercise: Exercise
  records: PersonalRecord[]
}

export async function loadSessionRecords(
  db: GetStrongDb,
  session: Session,
  exercises: Exercise[],
): Promise<ExerciseRecords[]> {
  const uniqueExercises = [...new Map(exercises.map((exercise) => [exercise.id, exercise])).values()]
  const results = await Promise.all(
    uniqueExercises.map(async (exercise) => {
      const history = await loadExerciseHistory(db, exercise.id)
      const current = history.find((entry) => entry.date === session.startedAt)
      const records = current ? findPersonalRecords(history, current, metricsForExercise(exercise)) : []
      return { exercise, records }
    }),
  )
  return results.filter((result) => result.records.length > 0)
}

function dateKeyToTime(dateKey: string): number {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day).getTime()
}

export function buildJournalSeries(entries: JournalEntry[], valueOf: (entry: JournalEntry) => number | undefined): ProgressPoint[] {
  return entries
    .flatMap((entry) => {
      const value = valueOf(entry)
      return value === undefined ? [] : [{ date: dateKeyToTime(entry.date), value }]
    })
    .sort((first, second) => first.date - second.date)
}

export function buildBodyweightSeries(entries: JournalEntry[]): ProgressPoint[] {
  return buildJournalSeries(entries, (entry) => entry.bodyweightKg)
}
