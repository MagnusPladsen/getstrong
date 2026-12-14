import type { Locale } from './locales'

/** Must match LOCALE_CACHE and LOCALE_PATH in public/push-sw.js. */
const LOCALE_CACHE = 'gs-preferences'
const LOCALE_PATH = '/__gs-locale'

/** Lets the service worker write the rest alert in the app's language; it cannot read localStorage. */
export async function shareLocaleWithServiceWorker(locale: Locale): Promise<void> {
  if (typeof caches === 'undefined') return
  try {
    await (await caches.open(LOCALE_CACHE)).put(LOCALE_PATH, new Response(locale))
  } catch {
    // Without Cache Storage the rest alert stays in English.
  }
}
