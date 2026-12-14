import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { BodyFigure } from '@/exercises/BodyFigure'
import { DIAGRAM_COLORS, formatMuscleLabel, MUSCLE_TO_DIAGRAM } from '@/exercises/muscles'
import { loadWeeklyMuscleSets, type MuscleSetCount } from './weekly-muscle-sets'

const LEVEL_THRESHOLDS = [1, 5, 10]
const HEAT_COLORS = [DIAGRAM_COLORS.light, DIAGRAM_COLORS.medium, DIAGRAM_COLORS.full]
const TARGET_SETS = 10

function heatLevel(sets: number): number {
  return LEVEL_THRESHOLDS.filter((threshold) => sets >= threshold).length
}

function buildHeatColors(counts: MuscleSetCount[]): Map<string, string> {
  const levelBySlug = new Map<string, number>()
  for (const { muscle, sets } of counts) {
    for (const slug of MUSCLE_TO_DIAGRAM[muscle]) {
      levelBySlug.set(slug, Math.max(levelBySlug.get(slug) ?? 0, heatLevel(sets)))
    }
  }
  return new Map([...levelBySlug].filter(([, level]) => level > 0).map(([slug, level]) => [slug, HEAT_COLORS[level - 1]]))
}

function MuscleSetList({ counts }: { counts: MuscleSetCount[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {counts.map(({ muscle, sets }) => (
        <li key={muscle} className="flex flex-col gap-1">
          <span className="flex justify-between text-sm">
            <span className="font-medium">{formatMuscleLabel(muscle)}</span>
            <span className="tabular-nums text-muted-foreground">{t('progress.weeklyMuscles.sets', { count: Math.round(sets * 10) / 10 })}</span>
          </span>
          <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${Math.min(100, (sets / TARGET_SETS) * 100)}%` }}
            />
          </span>
        </li>
      ))}
    </ul>
  )
}

export function WeeklyMusclesSection() {
  const counts = useLiveQuery(() => loadWeeklyMuscleSets(db), [])
  if (counts === undefined) return null
  const colorBySlug = buildHeatColors(counts)

  return (
    <section aria-labelledby="weekly-muscles-title" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id="weekly-muscles-title" className="text-lg font-semibold">{t('progress.weeklyMuscles.title')}</h2>
        <span className="text-sm text-muted-foreground">{t('progress.weeklyMuscles.subtitle')}</span>
      </div>
      {counts.length === 0 ? (
        <p className="text-muted-foreground">{t('progress.weeklyMuscles.empty')}</p>
      ) : (
        <>
          <div aria-hidden="true" className="flex justify-center gap-6">
            <BodyFigure side="front" colorBySlug={colorBySlug} />
            <BodyFigure side="back" colorBySlug={colorBySlug} />
          </div>
          <MuscleSetList counts={counts} />
          <p className="text-xs text-muted-foreground">
            {t('progress.weeklyMuscles.footnote', { count: TARGET_SETS })}
          </p>
        </>
      )}
    </section>
  )
}
