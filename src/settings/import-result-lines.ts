import type { ImportResult } from '@/import/import-workouts'

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

/** One line per thing an import changed, for the result dialog. */
export function resultLines(result: ImportResult): string[] {
  const lines = [`${plural(result.workouts, 'workout')} added`]
  if (result.skipped > 0) lines.push(`${plural(result.skipped, 'workout')} already here, skipped`)
  if (result.relinkedWorkouts > 0) lines.push(`${plural(result.relinkedWorkouts, 'earlier workout')} moved onto GetStrong exercises`)
  if (result.newExercises > 0) lines.push(`${plural(result.newExercises, 'new exercise')} created`)
  return lines
}
