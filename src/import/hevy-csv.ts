import type { SetKind } from '@/db/types'
import { displayToKg } from '@/lib/units'
import { toCsvTable } from './csv-parse'
import { hasSetValues, parseOptionalNumber, WorkoutCollector, type ImportedSet, type ImportedWorkout } from './imported-workout'

const SET_TYPE_KINDS: Record<string, SetKind> = { warmup: 'warmup', dropset: 'drop', failure: 'failure', normal: 'normal' }
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const METERS_PER_KM = 1000
const METERS_PER_MILE = 1609.344

/** Reads Hevy's "15 Jan 2024, 08:30" or an ISO date. */
export function parseHevyDate(text: string): number {
  const match = /^(\d{1,2}) (\w{3}) (\d{4}),? (\d{1,2}):(\d{2})/.exec(text.trim())
  const monthIndex = match ? MONTHS.indexOf(match[2].toLowerCase()) : -1
  const timestamp = match && monthIndex !== -1
    ? new Date(Number(match[3]), monthIndex, Number(match[1]), Number(match[4]), Number(match[5])).getTime()
    : new Date(text).getTime()
  if (Number.isNaN(timestamp)) throw new Error(`Unreadable date "${text}" in the Hevy file`)
  return timestamp
}

/** Parses a Hevy workouts CSV export. */
export function parseHevyCsv(text: string): ImportedWorkout[] {
  const table = toCsvTable(text)
  if (!table.header('exercise_title') || !table.header('start_time')) {
    throw new Error('This doesn’t look like a Hevy export. Pick the CSV from Hevy › Settings › Export & import data.')
  }
  const collector = new WorkoutCollector()
  for (const row of table.rows) {
    const startText = table.read(row, 'start_time')
    const name = table.read(row, 'title') || 'Workout'
    const workout = collector.workout(`${startText}|${name}`, () => {
      const startedAt = parseHevyDate(startText)
      const endText = table.read(row, 'end_time')
      return { name, startedAt, endedAt: endText ? parseHevyDate(endText) : startedAt, comment: table.read(row, 'description'), exercises: [] }
    })
    const exercise = WorkoutCollector.exercise(workout, table.read(row, 'exercise_title'))
    exercise.note ||= table.read(row, 'exercise_notes')
    exercise.supersetKey ??= table.read(row, 'superset_id') || undefined
    const weightKg = parseOptionalNumber(table.read(row, 'weight_kg'))
    const weightLb = parseOptionalNumber(table.read(row, 'weight_lbs'))
    const distanceKm = parseOptionalNumber(table.read(row, 'distance_km'))
    const distanceMiles = parseOptionalNumber(table.read(row, 'distance_miles'))
    const set: ImportedSet = {
      kind: SET_TYPE_KINDS[table.read(row, 'set_type').toLowerCase()] ?? 'normal',
      weightKg: weightKg ?? (weightLb === undefined ? undefined : displayToKg(weightLb, 'lb')),
      reps: parseOptionalNumber(table.read(row, 'reps')),
      durationSec: parseOptionalNumber(table.read(row, 'duration_seconds')),
      distanceM: distanceKm !== undefined ? distanceKm * METERS_PER_KM : distanceMiles === undefined ? undefined : distanceMiles * METERS_PER_MILE,
      rpe: parseOptionalNumber(table.read(row, 'rpe')),
    }
    if (hasSetValues(set)) exercise.sets.push(set)
  }
  return collector.result()
}
