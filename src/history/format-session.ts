import { kgToDisplay, type WeightUnit } from '@/lib/units'

const MONTH_FORMAT = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' })
const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

export function formatMonthHeading(timestamp: number): string {
  return MONTH_FORMAT.format(timestamp)
}

export function formatSessionDay(timestamp: number): string {
  return DATE_FORMAT.format(timestamp).replace(',', '')
}

export function formatDurationMinutes(durationMs: number): string {
  return `${Math.round(durationMs / 60_000)} min`
}

export function formatVolume(volumeKg: number, unit: WeightUnit): string {
  return `${Math.round(kgToDisplay(volumeKg, unit)).toLocaleString('en-US')} ${unit}`
}
