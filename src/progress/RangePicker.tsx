import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { dateFormat } from './intl-cache'
import { STATS_RANGES, statsRangeLabel, type StatsPeriod, type StatsRange } from './stats'

interface RangePickerProps {
  range: StatsRange
  onChange: (range: StatsRange) => void
  /** With a period, a line under the pills says which dates it covers and what it is compared with. */
  period?: StatsPeriod
}

/** The range every number and chart on the Progress page follows. */
export function RangePicker({ range, onChange, period }: RangePickerProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div role="group" aria-label={t('progress.stats.rangeLabel')} className="flex gap-0.5 rounded-full bg-muted p-1">
        {STATS_RANGES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === range}
            onClick={() => onChange(option)}
            className={cn(
              'min-h-11 flex-auto whitespace-nowrap rounded-full px-1.5 text-[13px] font-medium min-[360px]:px-2 min-[360px]:text-sm',
              option === range ? 'bg-primary/15 font-semibold text-foreground ring-1 ring-primary/60 ring-inset' : 'text-muted-foreground',
            )}
          >
            {statsRangeLabel(option)}
          </button>
        ))}
      </div>
      {period && (
        <p className="px-1 text-xs text-muted-foreground">
          {t(`progress.period.summary.${range}`, { from: dateFormat({ day: 'numeric', month: 'short', year: range === 'all' || range === '1y' ? 'numeric' : undefined }).format(period.from) })}
        </p>
      )}
    </div>
  )
}
