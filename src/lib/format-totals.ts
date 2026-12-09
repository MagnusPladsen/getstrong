const HOURS = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })

/** "3-week streak", or "No streak yet" instead of a zero streak. */
export function formatWeekStreak(weeks: number): string {
  return weeks > 0 ? `${weeks}-week streak` : 'No streak yet'
}

/** Minutes under an hour, hours from an hour up. */
export function formatTrainingTime(minutes: number): string {
  return minutes < 60 ? `${Math.round(minutes)} min` : `${HOURS.format(minutes / 60)} h`
}
