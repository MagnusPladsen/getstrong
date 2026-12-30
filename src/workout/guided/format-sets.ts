import { t } from '@/i18n/translate'
import type { PlanItem } from './generator'

/** "3 × 8 to 10" or "3 × 45 s". */
export function formatSets(item: PlanItem): string {
  if (item.durationSec !== undefined) return t('workout.guided.plan.setsTime', { sets: item.sets, seconds: item.durationSec })
  if (item.repsLow === undefined || item.repsHigh === undefined) return t('templates.setCount', { count: item.sets })
  return t('workout.guided.plan.setsReps', { sets: item.sets, low: item.repsLow, high: item.repsHigh })
}
