import { t } from '@/i18n/translate'

/** "3-week streak", or "No streak yet" instead of a zero streak. */
export function formatWeekStreak(weeks: number): string {
  return weeks > 0 ? t('common.streak.weeks', { count: weeks }) : t('common.streak.none')
}

/** Minutes under an hour, hours from an hour up. */
/** Whole hours from 100 h up, so big totals fit a stat tile. */
export function formatTrainingTime(minutes: number): string {
  if (minutes < 60) return t('common.duration.minutes', { count: Math.round(minutes) })
  const hours = minutes / 60
  return t('common.duration.hours', { count: hours >= 100 ? Math.round(hours) : Math.round(hours * 10) / 10 })
}
