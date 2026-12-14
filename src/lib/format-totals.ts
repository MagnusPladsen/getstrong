import { t } from '@/i18n/translate'

/** "3-week streak", or "No streak yet" instead of a zero streak. */
export function formatWeekStreak(weeks: number): string {
  return weeks > 0 ? t('common.streak.weeks', { count: weeks }) : t('common.streak.none')
}

/** Minutes under an hour, hours from an hour up. */
export function formatTrainingTime(minutes: number): string {
  if (minutes < 60) return t('common.duration.minutes', { count: Math.round(minutes) })
  return t('common.duration.hours', { count: Math.round(minutes / 6) / 10 })
}
