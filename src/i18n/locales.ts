export const LOCALES = ['en', 'nb', 'pl'] as const
export type Locale = (typeof LOCALES)[number]

/** Each language's own name, shown in the language picker. */
export const LOCALE_NAMES: Readonly<Record<Locale, string>> = {
  en: 'English',
  nb: 'Norsk (bokmål)',
  pl: 'Polski',
}

/** BCP 47 tag passed to Intl for dates and numbers. */
export const INTL_LOCALE: Readonly<Record<Locale, string>> = {
  en: 'en-GB',
  nb: 'nb-NO',
  pl: 'pl-PL',
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** The app language for one browser language tag, or undefined when the app is not translated to it. Norwegian variants map to bokmål. */
export function localeForLanguage(language: string): Locale | undefined {
  const base = language.toLowerCase().split('-')[0]
  if (base === 'nb' || base === 'no' || base === 'nn') return 'nb'
  return isLocale(base) ? base : undefined
}

/** Picks the first supported language from the browser's list. */
export function localeFromLanguages(languages: readonly string[]): Locale {
  for (const language of languages) {
    const locale = localeForLanguage(language)
    if (locale) return locale
  }
  return 'en'
}
