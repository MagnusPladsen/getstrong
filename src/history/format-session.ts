import { intlLocale, t } from '@/i18n/translate'
import { kgToDisplay, type WeightUnit } from '@/lib/units'

const MS_PER_MINUTE = 60_000

/** Intl formatters are slow to build and lists ask for one per row, so each language builds each kind once. */
function oncePerLocale<Format>(build: (locale: string) => Format): () => Format {
  const formats = new Map<string, Format>()
  return () => {
    const locale = intlLocale()
    let format = formats.get(locale)
    if (!format) {
      format = build(locale)
      formats.set(locale, format)
    }
    return format
  }
}

const monthHeadingFormat = oncePerLocale((locale) => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }))
const sessionDayFormat = oncePerLocale((locale) => new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }))
const wholeNumberFormat = oncePerLocale((locale) => new Intl.NumberFormat(locale))

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase(intlLocale()) + text.slice(1)
}

export function formatMonthHeading(timestamp: number): string {
  return capitalize(monthHeadingFormat().format(timestamp))
}

export function formatSessionDay(timestamp: number): string {
  return sessionDayFormat().format(timestamp).replace(',', '')
}

export function formatDurationMinutes(durationMs: number): string {
  return t('history.minutes', { count: Math.round(durationMs / MS_PER_MINUTE) })
}

export function formatVolume(volumeKg: number, unit: WeightUnit): string {
  return `${wholeNumberFormat().format(Math.round(kgToDisplay(volumeKg, unit)))} ${unit}`
}
