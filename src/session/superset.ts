import type { SessionExercise } from '@/db/types'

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

export function buildSupersetLabels(exercises: SessionExercise[]): Map<string, string> {
  const letters = new Map<string, string>()
  const labels = new Map<string, string>()
  for (const row of exercises) {
    if (!row.supersetId) continue
    if (!letters.has(row.supersetId)) letters.set(row.supersetId, String.fromCharCode(65 + letters.size))
    labels.set(row.id, `Superset ${letters.get(row.supersetId)}`)
  }
  return labels
}
