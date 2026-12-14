import type { MuscleSetCount } from '@/progress/weekly-muscle-sets'
import { formatMuscleLabel } from '@/exercises/muscles'
import { t } from '@/i18n/translate'
import { MuscleLegend, MuscleMap } from './MuscleMap'

const LISTED_MUSCLES = 6

function formatSets(sets: number): string {
  return t('finish.muscles.sets', { count: Math.round(sets * 10) / 10 })
}

/** Shaded body diagram plus the most trained muscles, for a workout or a template. */
export function MuscleSummarySection({ counts }: { counts: MuscleSetCount[] }) {
  if (counts.length === 0) return null
  return (
    <section aria-label={t('finish.muscles.title')} className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <h2 className="font-semibold">{t('finish.muscles.title')}</h2>
      <MuscleMap counts={counts} className="flex h-56 justify-center gap-4" />
      <MuscleLegend />
      <ul className="flex flex-wrap justify-center gap-2">
        {counts.slice(0, LISTED_MUSCLES).map((entry) => (
          <li key={entry.muscle} className="rounded-full bg-secondary px-3 py-1 text-sm">
            {formatMuscleLabel(entry.muscle)} · {formatSets(entry.sets)}
          </li>
        ))}
      </ul>
    </section>
  )
}
