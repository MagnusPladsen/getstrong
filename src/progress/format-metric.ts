import { formatDuration } from '@/lib/parse-number'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import type { ProgressMetric } from './progress-data'

export const METRIC_LABELS: Record<ProgressMetric, string> = {
  topWeight: 'Top weight',
  estimatedOneRepMax: 'Est. 1RM',
  volume: 'Volume',
  maxReps: 'Max reps',
  totalReps: 'Total reps',
  longestTime: 'Longest time',
  totalDistance: 'Distance',
  leastAssistance: 'Least assistance',
}

function formatDistance(meters: number): string {
  return meters >= 1000 ? `${Math.round(meters / 10) / 100} km` : `${Math.round(meters)} m`
}

export function formatMetricValue(metric: ProgressMetric, value: number, unit: WeightUnit): string {
  switch (metric) {
    case 'topWeight':
    case 'estimatedOneRepMax':
    case 'leastAssistance':
      return `${Math.round(kgToDisplay(value, unit) * 10) / 10} ${unit}`
    case 'volume':
      return `${Math.round(kgToDisplay(value, unit)).toLocaleString('en-US')} ${unit}`
    case 'maxReps':
    case 'totalReps':
      return `${value} reps`
    case 'longestTime':
      return formatDuration(value)
    case 'totalDistance':
      return formatDistance(value)
  }
}
