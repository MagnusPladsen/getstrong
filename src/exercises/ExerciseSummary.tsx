import type { Exercise } from '@/db/types'
import { ExerciseThumb } from './ExerciseThumb'
import { formatEquipmentLabel, formatMuscleLabel } from './muscles'

export function ExerciseSummary({ exercise }: { exercise: Exercise }) {
  return (
    <>
      <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} />
      <span className="flex min-w-0 flex-col">
        <span className="font-medium">{exercise.name}</span>
        <span className="text-sm text-muted-foreground">
          {formatMuscleLabel(exercise.group)} · {formatEquipmentLabel(exercise.equipment)}
        </span>
      </span>
    </>
  )
}
