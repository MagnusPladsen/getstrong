import type { Muscle } from '@/db/types'
import { BodyFigure } from './BodyFigure'
import { DIAGRAM_COLORS, formatMuscleLabel, MUSCLE_TO_DIAGRAM } from './muscles'
import { t } from '@/i18n/translate'

interface MuscleDiagramProps {
  primary: Muscle[]
  secondary: Muscle[]
}

/** Diagram slugs of the primary muscles: these are filled solid. */
function primarySlugs(primary: Muscle[]): Set<string> {
  return new Set(primary.flatMap((muscle) => MUSCLE_TO_DIAGRAM[muscle]))
}

/** Diagram slugs worked only as secondary muscles: these are striped and outlined. */
function secondarySlugs(primary: Muscle[], secondary: Muscle[]): Set<string> {
  const solid = primarySlugs(primary)
  return new Set(secondary.flatMap((muscle) => MUSCLE_TO_DIAGRAM[muscle]).filter((slug) => !solid.has(slug)))
}

function buildLabel(primary: Muscle[], secondary: Muscle[]): string {
  const names = [...primary, ...secondary].map((muscle) => formatMuscleLabel(muscle).toLowerCase())
  return names.length > 0 ? t('exercises.diagram.worked', { muscles: names.join(', ') }) : t('exercises.diagram.none')
}

/** The same stripes as a hatched muscle, for the legend dot. */
const HATCH_SWATCH = `repeating-linear-gradient(45deg, ${DIAGRAM_COLORS.full} 0 1.5px, ${DIAGRAM_COLORS.hatchBase} 1.5px 4px)`

function LegendItem({ label, isHatched = false }: { label: string; isHatched?: boolean }) {
  const swatch = isHatched ? { background: HATCH_SWATCH, border: `1px solid ${DIAGRAM_COLORS.full}` } : { background: DIAGRAM_COLORS.full }
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" data-swatch={isHatched ? 'hatched' : 'solid'} className="size-3.5 rounded-full" style={swatch} />
      {label}
    </li>
  )
}

function MuscleChips({ title, muscles }: { title: string; muscles: Muscle[] }) {
  if (muscles.length === 0) return null
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h3 className="text-sm text-muted-foreground">{title}</h3>
      <ul className="flex flex-wrap gap-2">
        {muscles.map((muscle) => (
          <li key={muscle} className="rounded-full border border-border bg-card px-3 py-1 text-sm">
            {formatMuscleLabel(muscle)}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The body diagram followed by the primary and secondary muscles written out. */
export function ExerciseMuscles({ primary, secondary }: MuscleDiagramProps) {
  return (
    <>
      <MuscleDiagram primary={primary} secondary={secondary} />
      <MuscleChips title={t('exercises.detail.primaryMuscles')} muscles={primary} />
      <MuscleChips title={t('exercises.detail.secondaryMuscles')} muscles={secondary} />
    </>
  )
}

/** Front and back body drawings: primary muscles filled solid, secondary ones striped with an outline. */
export function MuscleDiagram({ primary, secondary }: MuscleDiagramProps) {
  const colorBySlug = new Map([...primarySlugs(primary)].map((slug) => [slug, DIAGRAM_COLORS.full]))
  const hatchedSlugs = secondarySlugs(primary, secondary)
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-4 py-5">
      <div role="img" aria-label={buildLabel(primary, secondary)} className="flex justify-center gap-6">
        <BodyFigure side="front" colorBySlug={colorBySlug} hatchedSlugs={hatchedSlugs} />
        <BodyFigure side="back" colorBySlug={colorBySlug} hatchedSlugs={hatchedSlugs} />
      </div>
      <ul aria-hidden="true" className="flex gap-4 text-xs text-muted-foreground">
        <LegendItem label={t('exercises.diagram.primary')} />
        {hatchedSlugs.size > 0 && <LegendItem label={t('exercises.diagram.secondary')} isHatched />}
      </ul>
    </div>
  )
}
