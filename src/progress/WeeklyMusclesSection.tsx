import { useLiveQuery } from 'dexie-react-hooks'
import Model, { type IExerciseData, type Muscle as DiagramMuscle } from 'react-body-highlighter'
import { db } from '@/db/db'
import { DIAGRAM_COLORS, formatMuscleLabel, MUSCLE_TO_DIAGRAM } from '@/exercises/muscles'
import { loadWeeklyMuscleSets, type MuscleSetCount } from './weekly-muscle-sets'

const LEVEL_THRESHOLDS = [1, 5, 10]
const HEAT_COLORS = [DIAGRAM_COLORS.light, DIAGRAM_COLORS.medium, DIAGRAM_COLORS.full]
const TARGET_SETS = 10

function heatLevel(sets: number): number {
  return LEVEL_THRESHOLDS.filter((threshold) => sets >= threshold).length
}

function buildHeatData(counts: MuscleSetCount[]): IExerciseData[] {
  const levelBySlug = new Map<string, number>()
  for (const { muscle, sets } of counts) {
    for (const slug of MUSCLE_TO_DIAGRAM[muscle]) {
      levelBySlug.set(slug, Math.max(levelBySlug.get(slug) ?? 0, heatLevel(sets)))
    }
  }
  return LEVEL_THRESHOLDS.map((_, index) => ({
    name: `level-${index + 1}`,
    muscles: [...levelBySlug].filter(([, level]) => level > index).map(([slug]) => slug as DiagramMuscle),
  }))
}

function formatSets(sets: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(sets)
}

function MuscleSetList({ counts }: { counts: MuscleSetCount[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {counts.map(({ muscle, sets }) => (
        <li key={muscle} className="flex flex-col gap-1">
          <span className="flex justify-between text-sm">
            <span className="font-medium">{formatMuscleLabel(muscle)}</span>
            <span className="tabular-nums text-muted-foreground">{formatSets(sets)} sets</span>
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
  const data = buildHeatData(counts)

  return (
    <section aria-labelledby="weekly-muscles-title" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id="weekly-muscles-title" className="text-lg font-semibold">This week</h2>
        <span className="text-sm text-muted-foreground">Working sets per muscle</span>
      </div>
      {counts.length === 0 ? (
        <p className="text-muted-foreground">No sets yet this week. Finish a set to light up the map.</p>
      ) : (
        <>
          <div aria-hidden="true" className="flex justify-center gap-4">
            <div className="w-32">
              <Model type="anterior" data={data} highlightedColors={HEAT_COLORS} bodyColor={DIAGRAM_COLORS.body} />
            </div>
            <div className="w-32">
              <Model type="posterior" data={data} highlightedColors={HEAT_COLORS} bodyColor={DIAGRAM_COLORS.body} />
            </div>
          </div>
          <MuscleSetList counts={counts} />
          <p className="text-xs text-muted-foreground">
            Bars fill at {TARGET_SETS} sets, a common weekly target. Secondary muscles count as half a set.
          </p>
        </>
      )}
    </section>
  )
}
