import type { Exercise } from '@/db/types'
import { CustomBadge } from './CustomBadge'
import { ExerciseThumb } from './ExerciseThumb'
import { formatEquipmentLabel, formatMuscleLabel } from './muscles'

/** Picture, name and muscle line of an exercise in a list row. The name wraps inside the room the row gives it. */
export function ExerciseSummary({ exercise }: { exercise: Exercise }) {
  return (
    <>
      <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} />
      <span className="flex min-w-0 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          {/* One long word (Norwegian "Diamantarmhevinger") breaks inside the row instead of running under the buttons beside it. */}
          <span className="min-w-0 font-medium hyphens-auto [overflow-wrap:anywhere]">{exercise.name}</span>
          {exercise.isCustom && <CustomBadge />}
        </span>
        <span className="text-sm text-muted-foreground">
          {formatMuscleLabel(exercise.group)} · {formatEquipmentLabel(exercise.equipment)}
        </span>
      </span>
    </>
  )
}
