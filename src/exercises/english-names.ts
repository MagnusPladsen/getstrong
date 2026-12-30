import type { Locale } from '@/i18n/locales'
import type { EnglishNames } from './exercise-repo'

let loading: Promise<EnglishNames> | undefined

/**
 * The built-in exercises' English names, for searching when the app shows them in another language.
 * Nothing in English, where the shown name already is the English one. Read once per launch.
 */
export async function loadEnglishNamesForSearch(locale: Locale): Promise<EnglishNames | undefined> {
  if (locale === 'en') return undefined
  loading ??= import('@/import/english-exercise-names').then(({ loadEnglishExerciseNames }) => loadEnglishExerciseNames())
  return loading
}
