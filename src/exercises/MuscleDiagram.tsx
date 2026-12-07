import Model, { type IExerciseData, type Muscle as DiagramMuscle } from 'react-body-highlighter'
import type { Muscle } from '@/db/types'
import { formatMuscleLabel, MUSCLE_TO_DIAGRAM } from './muscles'

const SECONDARY_COLOR = 'rgba(239, 68, 68, 0.5)'
const PRIMARY_COLOR = '#EF4444'
const HIGHLIGHT_COLORS = [SECONDARY_COLOR, PRIMARY_COLOR]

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

export function MuscleDiagram({ primary, secondary }: MuscleDiagramProps) {
  const data = buildDiagramData(primary, secondary)
  return (
    <div
      role="img"
      aria-label={buildLabel(primary, secondary)}
      className="flex justify-center gap-4"
    >
      <div aria-hidden="true" className="w-32">
        <Model type="anterior" data={data} highlightedColors={HIGHLIGHT_COLORS} />
      </div>
      <div aria-hidden="true" className="w-32">
        <Model type="posterior" data={data} highlightedColors={HIGHLIGHT_COLORS} />
      </div>
    </div>
  )
}
