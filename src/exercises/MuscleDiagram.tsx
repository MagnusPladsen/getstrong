import type { Muscle } from '@/db/types'
import { BodyFigure } from './BodyFigure'
import { DIAGRAM_COLORS, formatMuscleLabel, MUSCLE_TO_DIAGRAM } from './muscles'
import { t } from '@/i18n/translate'

interface MuscleDiagramProps {
  primary: Muscle[]
  secondary: Muscle[]
}

function buildColorBySlug(primary: Muscle[], secondary: Muscle[]): Map<string, string> {
  const colors = new Map<string, string>()
  for (const muscle of secondary) for (const slug of MUSCLE_TO_DIAGRAM[muscle]) colors.set(slug, DIAGRAM_COLORS.medium)
  for (const muscle of primary) for (const slug of MUSCLE_TO_DIAGRAM[muscle]) colors.set(slug, DIAGRAM_COLORS.full)
  return colors
}

function buildLabel(primary: Muscle[], secondary: Muscle[]): string {
  const names = [...primary, ...secondary].map((muscle) => formatMuscleLabel(muscle).toLowerCase())
  return names.length > 0 ? t('exercises.diagram.worked', { muscles: names.join(', ') }) : t('exercises.diagram.none')
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" className="size-3 rounded-full" style={{ background: color }} />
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

/** Front and back body drawings with the worked muscles filled in. */
export function MuscleDiagram({ primary, secondary }: MuscleDiagramProps) {
  const colorBySlug = buildColorBySlug(primary, secondary)
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-4 py-5">
      <div role="img" aria-label={buildLabel(primary, secondary)} className="flex justify-center gap-6">
        <BodyFigure side="front" colorBySlug={colorBySlug} />
        <BodyFigure side="back" colorBySlug={colorBySlug} />
      </div>
      <ul aria-hidden="true" className="flex gap-4 text-xs text-muted-foreground">
        <LegendItem color={DIAGRAM_COLORS.full} label={t('exercises.diagram.primary')} />
        {secondary.length > 0 && <LegendItem color={DIAGRAM_COLORS.medium} label={t('exercises.diagram.secondary')} />}
      </ul>
    </div>
  )
}
