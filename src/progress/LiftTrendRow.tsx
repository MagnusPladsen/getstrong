import { Link } from 'react-router'
import { t } from '@/i18n/translate'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { ChangeBadge } from './ChangeBadge'
import { formatSignedWeight } from './format-metric'
import { numberFormat } from './intl-cache'
import type { LiftTrend } from './progress-overview'
import { Sparkline } from './Sparkline'

const DECIMALS = 1

/** A weight rounded the way it is shown, so a change too small to show counts as no change. */
function displayWeight(kg: number, unit: WeightUnit): number {
  const factor = 10 ** DECIMALS
  return Math.round(kgToDisplay(kg, unit) * factor) / factor
}

/** One lift: its name, a small trend line, the newest estimated 1RM and how it moved. Opens the lift's charts. */
export function LiftTrendRow({ trend, unit }: { trend: LiftTrend; unit: WeightUnit }) {
  const latest = displayWeight(trend.latestKg, unit)
  const change = trend.changeKg === undefined ? undefined : displayWeight(trend.changeKg, unit)
  return (
    <Link to={`/exercises/${trend.exercise.id}`} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 py-1">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="line-clamp-2 font-medium leading-tight">{trend.exercise.name}</span>
        {change === undefined && <span className="text-xs text-muted-foreground">{t('progress.lifts.notInPeriod')}</span>}
      </span>
      {change !== undefined && <Sparkline values={trend.points.map((point) => point.value)} className="shrink-0 max-[339px]:hidden" />}
      <span className="flex shrink-0 flex-col items-end">
        <span className="font-display font-bold tabular-nums">
          {numberFormat({ maximumFractionDigits: DECIMALS }).format(latest)} {unit}
        </span>
        {change !== undefined && <ChangeBadge amount={change} text={formatSignedWeight(change, unit)} className="text-xs font-semibold" />}
      </span>
    </Link>
  )
}
