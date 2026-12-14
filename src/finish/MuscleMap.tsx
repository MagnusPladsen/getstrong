import type { Muscle } from '@/db/types'
import { BodySvg } from '@/exercises/BodyFigure'
import { DIAGRAM_COLORS, MUSCLE_TO_DIAGRAM } from '@/exercises/muscles'
import { t } from '@/i18n/translate'
import type { MuscleSetCount } from '@/progress/weekly-muscle-sets'

const FULL_SETS = 3
const MEDIUM_SETS = 1.5

function shadeFor(sets: number): string {
  if (sets >= FULL_SETS) return DIAGRAM_COLORS.full
  if (sets >= MEDIUM_SETS) return DIAGRAM_COLORS.medium
  return DIAGRAM_COLORS.light
}

/** Diagram slug → fill, keeping the strongest shade when muscles share a slug. */
function colorsForMuscles(counts: MuscleSetCount[]): Map<string, string> {
  const setsBySlug = new Map<string, number>()
  for (const { muscle, sets } of counts) {
    for (const slug of MUSCLE_TO_DIAGRAM[muscle as Muscle]) setsBySlug.set(slug, Math.max(setsBySlug.get(slug) ?? 0, sets))
  }
  return new Map([...setsBySlug].map(([slug, sets]) => [slug, shadeFor(sets)]))
}

/** Front and back anatomy drawings shaded by sets per muscle. Decorative: callers list the muscles in text. */
export function MuscleMap({ counts, className }: { counts: MuscleSetCount[]; className?: string }) {
  const colorBySlug = colorsForMuscles(counts)
  return (
    <div aria-hidden="true" className={className ?? 'flex justify-center gap-4'}>
      <BodySvg side="front" colorBySlug={colorBySlug} className="h-full w-auto max-w-[46%] overflow-visible" />
      <BodySvg side="back" colorBySlug={colorBySlug} className="h-full w-auto max-w-[46%] overflow-visible" />
    </div>
  )
}

function buildLegend() {
  return [
    { label: t('finish.muscles.atLeast', { count: FULL_SETS }), color: DIAGRAM_COLORS.full },
    { label: t('finish.muscles.atLeast', { count: MEDIUM_SETS }), color: DIAGRAM_COLORS.medium },
    { label: t('finish.muscles.some'), color: DIAGRAM_COLORS.light },
  ]
}

export function MuscleLegend() {
  return (
    <ul aria-label={t('finish.muscles.shading')} className="flex justify-center gap-4 text-xs text-muted-foreground">
      {buildLegend().map((entry) => (
        <li key={entry.label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: entry.color }} />
          {entry.label}
        </li>
      ))}
    </ul>
  )
}
