import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { buildConsistencyWeeks, CONSISTENCY_WEEKS, countWeekStreak, localDayKey } from './stats'

interface ConsistencyGridProps {
  trainedDays: Set<string>
  now: number
  isStreakShown?: boolean
}

export function ConsistencyGrid({ trainedDays, now, isStreakShown = true }: ConsistencyGridProps) {
  const weeks = buildConsistencyWeeks(now)
  const daysTrained = weeks.flat().filter((day) => trainedDays.has(localDayKey(day))).length
  return (
    <div className="flex flex-col gap-2">
      <div role="img" aria-label={t('progress.consistency.summaryLabel', { count: daysTrained, weeks: CONSISTENCY_WEEKS })} className="flex gap-1">
        {weeks.map((week) => (
          <div key={week[0]} className="flex flex-1 flex-col gap-1">
            {week.map((day) => (
              <span
                key={day}
                className={cn(
                  'aspect-square rounded-sm',
                  day > now ? 'bg-transparent' : trainedDays.has(localDayKey(day)) ? 'bg-primary' : 'bg-muted',
                )}
              />
            ))}
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {t('progress.consistency.summary', { count: daysTrained, weeks: CONSISTENCY_WEEKS })}
        {isStreakShown && ` · ${t('progress.consistency.streak', { count: countWeekStreak(trainedDays, now) })}`}
      </p>
    </div>
  )
}
