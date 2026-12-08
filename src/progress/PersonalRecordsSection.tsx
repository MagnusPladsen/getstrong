import { Trophy } from 'lucide-react'
import type { WeightUnit } from '@/lib/units'
import { formatMetricValue, METRIC_LABELS } from './format-metric'
import type { ExerciseRecords } from './personal-records'

export function PersonalRecordsSection({ entries, unit }: { entries: ExerciseRecords[]; unit: WeightUnit }) {
  if (entries.length === 0) return null
  return (
    <section aria-label="Personal records" className="flex flex-col gap-2 rounded-2xl border border-primary/40 bg-card p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Trophy aria-hidden="true" className="size-5 text-primary" />
        Personal records
      </h2>
      <ul className="flex flex-col gap-2">
        {entries.map(({ exercise, records }) => (
          <li key={exercise.id} className="flex flex-col">
            <span className="font-medium">{exercise.name}</span>
            <span className="text-sm text-muted-foreground">
              {records
                .map((record) => `${METRIC_LABELS[record.metric]} ${formatMetricValue(record.metric, record.value, unit)}`)
                .join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
