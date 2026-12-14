import { intlLocale, t } from '@/i18n/translate'
import { kgToDisplay, type WeightUnit } from '@/lib/units'

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase(intlLocale()) + text.slice(1)
}

export function formatMonthHeading(timestamp: number): string {
  return capitalize(new Intl.DateTimeFormat(intlLocale(), { month: 'long', year: 'numeric' }).format(timestamp))
}

export function formatSessionDay(timestamp: number): string {
  return new Intl.DateTimeFormat(intlLocale(), { weekday: 'short', day: 'numeric', month: 'short' }).format(timestamp).replace(',', '')
}

export function formatDurationMinutes(durationMs: number): string {
  return t('history.minutes', { count: Math.round(durationMs / 60_000) })
}

export function formatVolume(volumeKg: number, unit: WeightUnit): string {
  return `${Math.round(kgToDisplay(volumeKg, unit)).toLocaleString(intlLocale())} ${unit}`
}
