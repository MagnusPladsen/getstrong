import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { listJournalEntries } from '@/journal/journal-repo'
import { useToday } from '@/lib/use-today'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { getSetting } from '@/settings/settings-repo'
import { t } from '@/i18n/translate'
import { ChangeBadge } from './ChangeBadge'
import { dateFormat, numberFormat } from './intl-cache'
import { formatSignedWeight } from './format-metric'
import { LineChart } from './LineChart'
import { buildBodyweightSeries } from './personal-records'
import { trendOver } from './progress-overview'
import { periodFor, type StatsRange } from './stats'

const DECIMALS = 1

async function loadBodyweight() {
  return {
    points: buildBodyweightSeries(await listJournalEntries(db)),
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    now: Date.now(),
  }
}

/** The newest weigh-in and how it moved over the range, then the trend line. */
export function BodyweightSection({ range }: { range: StatsRange }) {
  const data = useLiveQuery(loadBodyweight, [])
  const today = useToday()
  if (data === undefined) return null
  const { points, unit, now } = data
  const round = (kg: number) => Math.round(kgToDisplay(kg, unit) * 10 ** DECIMALS) / 10 ** DECIMALS
  const formatValue = (value: number) => `${numberFormat({ maximumFractionDigits: DECIMALS }).format(round(value))} ${unit}`
  const trend = trendOver(points, periodFor(range, now, points[0]?.date ?? now).from)
  const chartPoints = trend.points.length >= 2 ? trend.points : points
  const change = trend.change === undefined ? undefined : round(trend.points[trend.points.length - 1].value) - round(trend.points[0].value)
  const latest = points.at(-1)

  return (
    <section aria-label={t('progress.bodyweight.title')} className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <h2 className="text-sm font-medium text-muted-foreground">{t('progress.bodyweight.title')}</h2>
          {latest && <p className="font-display text-3xl font-bold leading-tight tabular-nums">{formatValue(latest.value)}</p>}
          {change !== undefined && (
            <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
              <ChangeBadge amount={change} text={formatSignedWeight(change, unit)} isNeutral className="font-semibold" />
              {t('progress.bodyweight.since', { date: dateFormat({ day: 'numeric', month: 'short' }).format(trend.points[0].date) })}
            </p>
          )}
        </div>
        <Link to={`/journal/${today}`} className="flex min-h-11 shrink-0 items-center rounded-xl border border-border px-3 text-sm font-semibold">
          {t('progress.bodyweight.log')}
        </Link>
      </div>
      {chartPoints.length >= 2 ? (
        <LineChart points={chartPoints} label={t('progress.bodyweight.title')} formatValue={formatValue} highLabel={t('progress.chart.high')} />
      ) : (
        <p className="text-sm text-muted-foreground">{t(points.length === 1 ? 'progress.bodyweight.oneLogged' : 'progress.bodyweight.empty')}</p>
      )}
    </section>
  )
}
