import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '@/db/db'
import { BODY_MEASUREMENTS, type BodyMeasurement, type JournalEntry } from '@/db/types'
import { listJournalEntries } from '@/journal/journal-repo'
import { measurementLabel } from '@/journal/measurements'
import { intlLocale, t } from '@/i18n/translate'
import { cmToDisplay, lengthUnitFor, type WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { getSetting } from '@/settings/settings-repo'
import { LineChart } from './LineChart'
import { buildJournalSeries } from './personal-records'

type MeasurementMetric = BodyMeasurement | 'bodyFat'

const METRICS: MeasurementMetric[] = ['bodyFat', ...BODY_MEASUREMENTS]

function valueOf(metric: MeasurementMetric) {
  return (entry: JournalEntry) => (metric === 'bodyFat' ? entry.bodyFatPercent : entry.measurementsCm?.[metric])
}

function labelOf(metric: MeasurementMetric): string {
  return measurementLabel(metric)
}

async function loadMeasurements() {
  const entries = await listJournalEntries(db)
  const unit = await getSetting<WeightUnit>(db, 'unit', 'kg')
  const series = METRICS.map((metric) => ({ metric, points: buildJournalSeries(entries, valueOf(metric)) }))
  return { series: series.filter(({ points }) => points.length > 0), lengthUnit: lengthUnitFor(unit) }
}

export function MeasurementsSection() {
  const data = useLiveQuery(loadMeasurements, [])
  const [selected, setSelected] = useState<MeasurementMetric>()
  if (data === undefined || data.series.length === 0) return null
  const current = data.series.find(({ metric }) => metric === selected) ?? data.series[0]
  const formatValue = (value: number) =>
    current.metric === 'bodyFat'
      ? new Intl.NumberFormat(intlLocale(), { style: 'percent', maximumFractionDigits: 1 }).format(value / 100)
      : `${cmToDisplay(value, data.lengthUnit).toLocaleString(intlLocale())} ${data.lengthUnit}`

  return (
    <section aria-label={t('progress.measurements.title')} className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{t('progress.measurements.title')}</h2>
      <div role="group" aria-label={t('progress.measurements.group')} className="flex flex-wrap gap-2">
        {data.series.map(({ metric }) => (
          <button
            key={metric}
            type="button"
            aria-pressed={metric === current.metric}
            onClick={() => setSelected(metric)}
            className={cn(
              'min-h-11 rounded-full border px-4 text-sm font-medium',
              metric === current.metric ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
            )}
          >
            {labelOf(metric)}
          </button>
        ))}
      </div>
      {current.points.length >= 2 ? (
        <LineChart points={current.points} label={labelOf(current.metric)} formatValue={formatValue} highLabel={t('progress.chart.high')} />
      ) : (
        <p className="text-sm text-muted-foreground">
          {t('progress.measurements.oneLogged', { value: formatValue(current.points[0].value) })}
        </p>
      )}
    </section>
  )
}
