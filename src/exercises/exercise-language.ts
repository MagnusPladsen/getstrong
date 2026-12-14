import type { GetStrongDb } from '@/db/db'
import type { Locale } from '@/i18n/locales'

/** Bump when any exercise-text file changes, so every device rewrites its built-in exercises. */
export const EXERCISE_TEXT_VERSION = 2
export const EXERCISE_TEXT_APPLIED_SETTING = 'exerciseTextApplied'

interface ExerciseText {
  name: string
  instructions: string[]
}

type TextPart = Promise<{ default: Record<string, ExerciseText> }>

const LOADERS: Readonly<Record<Locale, () => TextPart[]>> = {
  en: () => [import('./exercise-text/en/part-1.json'), import('./exercise-text/en/part-2.json'), import('./exercise-text/en/part-3.json')],
  nb: () => [import('./exercise-text/nb/part-1.json'), import('./exercise-text/nb/part-2.json'), import('./exercise-text/nb/part-3.json')],
  pl: () => [import('./exercise-text/pl/part-1.json'), import('./exercise-text/pl/part-2.json'), import('./exercise-text/pl/part-3.json')],
}

async function loadTexts(locale: Locale): Promise<Record<string, ExerciseText>> {
  const parts = await Promise.all(LOADERS[locale]())
  return Object.assign({}, ...parts.map((part) => part.default))
}

/**
 * Writes built-in exercise names and steps in the chosen language into the local database.
 * Built-in exercises never sync, so each device can hold its own language; custom exercises are left alone.
 */
export async function applyExerciseLanguage(db: GetStrongDb, locale: Locale): Promise<void> {
  const marker = `${locale}:${EXERCISE_TEXT_VERSION}`
  const applied = await db.settings.get(EXERCISE_TEXT_APPLIED_SETTING)
  if (applied?.value === marker) return
  const texts = await loadTexts(locale)
  await db.transaction('rw', [db.exercises, db.settings], async () => {
    await db.exercises.filter((exercise) => !exercise.isCustom).modify((exercise) => {
      const text = texts[exercise.id]
      if (!text) return
      exercise.name = text.name
      exercise.instructions = text.instructions
    })
    await db.settings.put({ key: EXERCISE_TEXT_APPLIED_SETTING, value: marker })
  })
}
