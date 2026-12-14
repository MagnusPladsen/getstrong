import type { SessionExercise } from '@/db/types'
import { t } from '@/i18n/translate'

export function isLastInSuperset(exercises: SessionExercise[], sessionExerciseId: string): boolean {
  const current = exercises.find((row) => row.id === sessionExerciseId)
  if (!current?.supersetId) return true
  const members = exercises.filter((row) => row.supersetId === current.supersetId)
  return members.at(-1)?.id === sessionExerciseId
}

export function canLinkWithNext(exercises: SessionExercise[], sessionExerciseId: string): boolean {
  const index = exercises.findIndex((row) => row.id === sessionExerciseId)
  const next = exercises[index + 1]
  if (index === -1 || !next) return false
  return exercises[index].supersetId === undefined || exercises[index].supersetId !== next.supersetId
}

interface SupersetMember {
  supersetId?: string
}

export function labelSupersets(entries: SupersetMember[]): (string | undefined)[] {
  const letters = new Map<string, string>()
  return entries.map(({ supersetId }) => {
    if (!supersetId) return undefined
    if (!letters.has(supersetId)) letters.set(supersetId, String.fromCharCode(65 + letters.size))
    return t('session.superset.label', { letter: letters.get(supersetId) ?? '' })
  })
}

export function buildSupersetLabels(exercises: SessionExercise[]): Map<string, string> {
  const labels = labelSupersets(exercises)
  return new Map(exercises.flatMap((row, index) => (labels[index] ? [[row.id, labels[index]] as const] : [])))
}

function withoutSuperset<Entry extends SupersetMember>(entry: Entry): Entry {
  const copy = { ...entry }
  delete copy.supersetId
  return copy
}

export function dropLoneSupersets<Entry extends SupersetMember>(entries: Entry[]): Entry[] {
  const counts = new Map<string, number>()
  for (const { supersetId } of entries) if (supersetId) counts.set(supersetId, (counts.get(supersetId) ?? 0) + 1)
  return entries.map((entry) => (entry.supersetId && counts.get(entry.supersetId) === 1 ? withoutSuperset(entry) : entry))
}

export function linkEntryWithNext<Entry extends SupersetMember>(entries: Entry[], index: number, newId: () => string): Entry[] {
  const next = entries[index + 1]
  if (!entries[index] || !next) return entries
  const supersetId = entries[index].supersetId ?? next.supersetId ?? newId()
  return entries.map((entry, at) => (at === index || at === index + 1 ? { ...entry, supersetId } : entry))
}

export function leaveEntrySuperset<Entry extends SupersetMember>(entries: Entry[], index: number): Entry[] {
  return dropLoneSupersets(entries.map((entry, at) => (at === index ? withoutSuperset(entry) : entry)))
}
