import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { getSetting } from '@/settings/settings-repo'
import { t } from '@/i18n/translate'
import { formatMetricValue, metricLabel } from './format-metric'
import { LineChart } from './LineChart'
import { buildProgressSeries, loadExerciseHistory, LOWER_IS_BETTER, metricsForExercise } from './progress-data'

export function ProgressSection({ exercise }: { exercise: Exercise }) {
  const metrics = metricsForExercise(exercise)
  const [metric, setMetric] = useState(metrics[0])
  const data = useLiveQuery(
    async () => ({
      history: await loadExerciseHistory(db, exercise.id),
      unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    }),
    [exercise.id],
  )
  if (data === undefined) return null

  const points = buildProgressSeries(data.history, metric)
  const formatValue = (value: number) => formatMetricValue(metric, value, data.unit)

  return (
    <section aria-label={t('progress.exercise.title')} className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{t('progress.exercise.title')}</h2>
      {metrics.length > 1 && (
        <div role="group" aria-label={t('progress.exercise.metricGroup')} className="flex flex-wrap gap-2">
          {metrics.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={metric === option}
              onClick={() => setMetric(option)}
              className={cn(
                'min-h-11 rounded-full border px-4 text-sm font-medium',
                metric === option ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
              )}
            >
              {metricLabel(option)}
            </button>
          ))}
        </div>
      )}
      {points.length >= 2 ? (
        <LineChart
          points={points}
          label={metricLabel(metric)}
          formatValue={formatValue}
          highLabel={t(LOWER_IS_BETTER.has(metric) ? 'progress.chart.high' : 'progress.chart.best')}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          {points.length === 1
            ? t('progress.exercise.oneLogged', { value: formatValue(points[0].value) })
            : t('progress.exercise.empty')}
        </p>
      )}
    </section>
  )
}
