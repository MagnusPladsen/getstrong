import type { SetKind } from '@/db/types'
import { displayToKg, type WeightUnit } from '@/lib/units'
import { toCsvTable, type CsvTable } from './csv-parse'
import { hasSetValues, parseOptionalNumber, WorkoutCollector, type ImportedSet, type ImportedWorkout } from './imported-workout'

const SET_ORDER_KINDS: Record<string, SetKind> = { w: 'warmup', d: 'drop', f: 'failure' }
const METERS_PER_KM = 1000
const METERS_PER_MILE = 1609.344

function parseStrongDate(text: string): number {
  const timestamp = new Date(text.trim().replace(' ', 'T')).getTime()
  if (Number.isNaN(timestamp)) throw new Error(`Unreadable date "${text}" in the Strong file`)
  return timestamp
}

/** Reads "1h 5m", "45m", "30s" or plain seconds. */
export function parseStrongDurationSec(text: string, isSeconds: boolean): number {
  if (isSeconds) return parseOptionalNumber(text) ?? 0
  const part = (unit: string) => Number(new RegExp(`(\\d+)\\s*${unit}`).exec(text)?.[1] ?? 0)
  return part('h') * 3600 + part('m') * 60 + part('s')
}

function weightUnitOf(table: CsvTable, fallback: WeightUnit): WeightUnit {
  const header = table.header('weight') ?? ''
  if (header.includes('(kg)')) return 'kg'
  if (header.includes('(lb')) return 'lb'
  return fallback
}

function metersPerDistanceUnit(table: CsvTable, fallback: WeightUnit): number {
  const header = table.header('distance') ?? ''
  if (header.includes('(meters)') || header.includes('(m)')) return 1
  if (header.includes('(km)')) return METERS_PER_KM
  if (header.includes('(mi')) return METERS_PER_MILE
  return fallback === 'lb' ? METERS_PER_MILE : METERS_PER_KM
}

function readSetKind(setOrder: string): SetKind | undefined {
  const value = setOrder.trim().toLowerCase()
  if (/^\d+$/.test(value)) return 'normal'
  return SET_ORDER_KINDS[value]
}

/** Parses a Strong CSV export. Weights without a unit in the header are read in `fallbackUnit`. */
export function parseStrongCsv(text: string, fallbackUnit: WeightUnit): ImportedWorkout[] {
  const table = toCsvTable(text)
  if (!table.header('exercise name') || !table.header('set order')) {
    throw new Error('This doesn’t look like a Strong export. Pick the CSV from Strong › Settings › Export data.')
  }
  const weightUnit = weightUnitOf(table, fallbackUnit)
  const metersPerDistance = metersPerDistanceUnit(table, fallbackUnit)
  const isDurationInSeconds = (table.header('duration') ?? '').includes('(sec')
  const collector = new WorkoutCollector()

  for (const row of table.rows) {
    const kind = readSetKind(table.read(row, 'set order'))
    if (!kind) continue
    const date = table.read(row, 'date')
    const name = table.read(row, 'workout name') || 'Workout'
    const workout = collector.workout(`${table.read(row, 'workout #')}|${date}|${name}`, () => {
      const startedAt = parseStrongDate(date)
      const durationSec = parseStrongDurationSec(table.read(row, 'duration'), isDurationInSeconds)
      return { name, startedAt, endedAt: startedAt + durationSec * 1000, comment: table.read(row, 'workout notes'), exercises: [] }
    })
    const exercise = WorkoutCollector.exercise(workout, table.read(row, 'exercise name'))
    const weight = parseOptionalNumber(table.read(row, 'weight'))
    const distance = parseOptionalNumber(table.read(row, 'distance'))
    const set: ImportedSet = {
      kind,
      weightKg: weight === undefined ? undefined : displayToKg(weight, weightUnit),
      reps: parseOptionalNumber(table.read(row, 'reps')),
      durationSec: parseOptionalNumber(table.read(row, 'seconds')),
      distanceM: distance === undefined ? undefined : distance * metersPerDistance,
      rpe: parseOptionalNumber(table.read(row, 'rpe')),
    }
    const note = table.read(row, 'notes')
    if (note && !exercise.note) exercise.note = note
    if (hasSetValues(set)) exercise.sets.push(set)
  }
  return collector.result()
}
