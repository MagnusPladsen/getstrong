import type { GetStrongDb } from '@/db/db'
import type { Exercise, Session, SessionExercise, SetEntry } from '@/db/types'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { toDateKey } from '@/lib/dates'
import { saveFile } from '@/lib/save-file'
import { t, type TranslationKey } from '@/i18n/translate'

const HEADER_KEYS: TranslationKey[] = [
  'settings.csv.date',
  'settings.csv.workout',
  'settings.csv.durationMin',
  'settings.csv.exercise',
  'settings.csv.superset',
  'settings.csv.set',
  'settings.csv.setType',
  'settings.csv.weight',
  'settings.csv.unit',
  'settings.csv.reps',
  'settings.csv.distanceM',
  'settings.csv.seconds',
  'settings.csv.rpe',
  'settings.csv.exerciseNote',
  'settings.csv.workoutNote',
]

export interface CsvSource {
  sessions: Session[]
  sessionExercises: SessionExercise[]
  sets: SetEntry[]
  exercises: Exercise[]
}

function escapeCell(value: string | number | undefined): string {
  if (value === undefined) return ''
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp)
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  return `${toDateKey(date)} ${time}`
}

function buildSetRow(set: SetEntry, session: Session, entry: SessionExercise, exercise: Exercise | undefined, unit: WeightUnit) {
  const durationMin = Math.round(((session.endedAt ?? session.startedAt) - session.startedAt) / 60_000)
  return [
    formatTimestamp(session.startedAt),
    session.name,
    durationMin,
    exercise?.name ?? t('settings.csv.unknownExercise'),
    entry.supersetId ? t('settings.csv.yes') : undefined,
    set.order + 1,
    set.kind ?? 'normal',
    set.weightKg === undefined ? undefined : kgToDisplay(set.weightKg, unit),
    set.weightKg === undefined ? undefined : unit,
    set.reps,
    set.distanceM,
    set.durationSec,
    set.rpe,
    entry.note || undefined,
    session.comment || undefined,
  ]
}

export function buildWorkoutCsv(source: CsvSource, unit: WeightUnit): string {
  const sessionById = new Map(source.sessions.map((session) => [session.id, session]))
  const entryById = new Map(source.sessionExercises.map((entry) => [entry.id, entry]))
  const exerciseById = new Map(source.exercises.map((exercise) => [exercise.id, exercise]))
  const rows = source.sets.flatMap((set) => {
    const session = sessionById.get(set.sessionId)
    const entry = entryById.get(set.sessionExerciseId)
    if (!set.done || !session || session.endedAt === undefined || !entry) return []
    return [{ sortKey: [session.startedAt, entry.order, set.order], cells: buildSetRow(set, session, entry, exerciseById.get(set.exerciseId), unit) }]
  })
  rows.sort((a, b) => a.sortKey[0] - b.sortKey[0] || a.sortKey[1] - b.sortKey[1] || a.sortKey[2] - b.sortKey[2])
  const headers = HEADER_KEYS.map((key) => t(key))
  return [headers, ...rows.map((row) => row.cells)].map((cells) => cells.map(escapeCell).join(',')).join('\n')
}

export async function exportWorkoutCsv(db: GetStrongDb, unit: WeightUnit): Promise<void> {
  const source: CsvSource = {
    sessions: await db.sessions.toArray(),
    sessionExercises: await db.sessionExercises.toArray(),
    sets: await db.sets.toArray(),
    exercises: await db.exercises.toArray(),
  }
  const blob = new Blob([buildWorkoutCsv(source, unit)], { type: 'text/csv' })
  await saveFile(blob, `getstrong-workouts-${toDateKey(new Date())}.csv`)
}
