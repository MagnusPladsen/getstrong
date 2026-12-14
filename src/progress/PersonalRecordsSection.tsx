import { Trophy } from 'lucide-react'
import type { WeightUnit } from '@/lib/units'
import { t } from '@/i18n/translate'
import { formatMetricValue, metricLabel } from './format-metric'
import type { ExerciseRecords } from './personal-records'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'

export function PersonalRecordsSection({ entries, unit }: { entries: ExerciseRecords[]; unit: WeightUnit }) {
  if (entries.length === 0) return null
  return (
    <section aria-label={t('progress.records.title')} className="flex flex-col gap-2 rounded-2xl border border-primary/40 bg-card p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Trophy aria-hidden="true" className="size-5 text-primary" />
        {t('progress.records.title')}
      </h2>
      <ul className="flex flex-col gap-2">
        {entries.map(({ exercise, records }) => (
          <li key={exercise.id} className="flex items-center gap-3">
            <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} />
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{exercise.name}</span>
              <span className="text-sm text-muted-foreground">
                {records
                  .map((record) => `${metricLabel(record.metric)} ${formatMetricValue(record.metric, record.value, unit)}`)
                  .join(' · ')}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
