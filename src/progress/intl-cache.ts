import { intlLocale } from '@/i18n/translate'

/** Intl formatters are slow to build, and lists build one per row. Each language and option set gets one. */
const dateFormats = new Map<string, Intl.DateTimeFormat>()
const numberFormats = new Map<string, Intl.NumberFormat>()

function cacheKey(options: object): string {
  return `${intlLocale()}|${JSON.stringify(options)}`
}

/** A shared date formatter for the active language. */
export function dateFormat(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = cacheKey(options)
  let format = dateFormats.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat(intlLocale(), options)
    dateFormats.set(key, format)
  }
  return format
}

/** A shared number formatter for the active language. */
export function numberFormat(options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const key = cacheKey(options)
  let format = numberFormats.get(key)
  if (!format) {
    format = new Intl.NumberFormat(intlLocale(), options)
    numberFormats.set(key, format)
  }
  return format
}
