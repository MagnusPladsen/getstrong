import { t } from '@/i18n/translate'
import { formatDuration } from '@/lib/parse-number'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import type { ProgressMetric } from './progress-data'
import { numberFormat } from './intl-cache'

export function metricLabel(metric: ProgressMetric): string {
  return t(`progress.metrics.${metric}`)
}

function formatNumber(value: number, maximumFractionDigits: number): string {
  return numberFormat({ maximumFractionDigits }).format(value)
}

function formatDistance(meters: number): string {
  return meters >= 1000 ? `${formatNumber(meters / 1000, 2)} km` : `${formatNumber(meters, 0)} m`
}

export function formatMetricValue(metric: ProgressMetric, value: number, unit: WeightUnit): string {
  switch (metric) {
    case 'topWeight':
    case 'estimatedOneRepMax':
    case 'leastAssistance':
      return `${formatNumber(kgToDisplay(value, unit), 1)} ${unit}`
    case 'volume':
      return `${formatNumber(kgToDisplay(value, unit), 0)} ${unit}`
    case 'maxReps':
    case 'totalReps':
      return t('progress.units.reps', { count: value })
    case 'longestTime':
      return formatDuration(value)
    case 'totalDistance':
      return formatDistance(value)
  }
}

/** "+2.5 kg": a signed amount of weight, already in the person's unit. */
export function formatSignedWeight(amount: number, unit: WeightUnit): string {
  return `${numberFormat({ maximumFractionDigits: 1, signDisplay: 'exceptZero' }).format(amount)} ${unit}`
}
