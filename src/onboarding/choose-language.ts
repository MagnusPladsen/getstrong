import { db } from '@/db/db'
import { applyExerciseLanguage } from '@/exercises/exercise-language'
import { setLocale } from '@/i18n/locale-store'
import type { Locale } from '@/i18n/locales'
import { loadCatalog } from '@/i18n/translate'

/**
 * Switches the app to `locale`: its texts and the built-in exercise texts are fetched first, then every screen
 * changes at once. If a fetch fails (offline before the app was saved for offline use) the switch still
 * happens: missing texts show in English and are fetched on the next launch.
 */
export async function chooseLanguage(locale: Locale): Promise<void> {
  const catalog = loadCatalog(locale).catch((error: unknown) => console.error('Could not load the language', error))
  try {
    await applyExerciseLanguage(db, locale)
  } catch (error) {
    // The screens can still switch; the exercise texts are rewritten on the next launch.
    console.error('Could not rewrite exercise texts', error)
  }
  await catalog
  setLocale(locale)
}
