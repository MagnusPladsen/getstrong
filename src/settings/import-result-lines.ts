import type { ImportResult } from '@/import/import-workouts'
import { t } from '@/i18n/translate'

/** One line per thing an import changed, for the result dialog. */
export function resultLines(result: ImportResult): string[] {
  const lines = [t('settings.importResult.added', { count: result.workouts })]
  if (result.skipped > 0) lines.push(t('settings.importResult.skipped', { count: result.skipped }))
  if (result.relinkedWorkouts > 0) lines.push(t('settings.importResult.relinked', { count: result.relinkedWorkouts }))
  if (result.newExercises > 0) lines.push(t('settings.importResult.newExercises', { count: result.newExercises }))
  return lines
}
