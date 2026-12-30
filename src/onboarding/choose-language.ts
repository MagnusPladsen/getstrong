import { db } from '@/db/db'
import { applyExerciseLanguage } from '@/exercises/exercise-language'
import { setLocale } from '@/i18n/locale-store'
import type { Locale } from '@/i18n/locales'

/** Switches the app to `locale` the way Settings does: built-in exercise texts first, then every screen. */
export async function chooseLanguage(locale: Locale): Promise<void> {
  try {
    await applyExerciseLanguage(db, locale)
  } catch (error) {
    // The screens can still switch; the exercise texts are rewritten on the next launch.
    console.error('Could not rewrite exercise texts', error)
  }
  setLocale(locale)
}
