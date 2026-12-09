import Model, { type IExerciseData, type Muscle as DiagramMuscle } from 'react-body-highlighter'
import type { Muscle } from '@/db/types'
import { DIAGRAM_COLORS, formatMuscleLabel, MUSCLE_TO_DIAGRAM } from './muscles'

const HIGHLIGHT_COLORS = [DIAGRAM_COLORS.medium, DIAGRAM_COLORS.full]

interface MuscleDiagramProps {
  primary: Muscle[]
  secondary: Muscle[]
}

function toDiagramSlugs(muscles: Muscle[]): DiagramMuscle[] {
  const slugs = muscles.flatMap((muscle) => MUSCLE_TO_DIAGRAM[muscle])
  return [...new Set(slugs)] as DiagramMuscle[]
}

function buildDiagramData(primary: Muscle[], secondary: Muscle[]): IExerciseData[] {
  const primarySlugs = toDiagramSlugs(primary)
  const secondarySlugs = toDiagramSlugs(secondary).filter((slug) => !primarySlugs.includes(slug))
  return [
    { name: 'primary', muscles: primarySlugs },
    { name: 'primary', muscles: primarySlugs },
    { name: 'secondary', muscles: secondarySlugs },
  ]
}

function buildLabel(primary: Muscle[], secondary: Muscle[]): string {
  const names = [...primary, ...secondary].map((muscle) => formatMuscleLabel(muscle).toLowerCase())
  return names.length > 0 ? `Worked muscles: ${names.join(', ')}` : 'No muscles highlighted'
}

function DiagramView({ type, label, data }: { type: 'anterior' | 'posterior'; label: string; data: IExerciseData[] }) {
  return (
    <figure aria-hidden="true" className="flex w-32 flex-col items-center gap-2">
      <Model type={type} data={data} highlightedColors={HIGHLIGHT_COLORS} bodyColor={DIAGRAM_COLORS.body} />
      <figcaption className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</figcaption>
    </figure>
  )
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" className="size-3 rounded-full" style={{ background: color }} />
      {label}
    </li>
  )
}

export function MuscleDiagram({ primary, secondary }: MuscleDiagramProps) {
  const data = buildDiagramData(primary, secondary)
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-4 py-5">
      <div role="img" aria-label={buildLabel(primary, secondary)} className="flex justify-center gap-6">
        <DiagramView type="anterior" label="Front" data={data} />
        <DiagramView type="posterior" label="Back" data={data} />
      </div>
      <ul aria-hidden="true" className="flex gap-4 text-xs text-muted-foreground">
        <LegendItem color={DIAGRAM_COLORS.full} label="Primary" />
        {secondary.length > 0 && <LegendItem color={DIAGRAM_COLORS.medium} label="Secondary" />}
      </ul>
    </div>
  )
}
