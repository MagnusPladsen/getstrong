import type { Exercise } from '@/db/types'
import { CustomBadge } from './CustomBadge'
import { ExerciseThumb } from './ExerciseThumb'
import { formatEquipmentLabel, formatMuscleLabel } from './muscles'

interface ExerciseSummaryProps {
  exercise: Exercise
  /** Off when the row shows the picture itself, as its how-to button (`HowToThumb`). */
  hasThumb?: boolean
}

/** Picture, name and muscle line of an exercise in a list row. The name wraps to two lines inside the room the row gives it. */
export function ExerciseSummary({ exercise, hasThumb = true }: ExerciseSummaryProps) {
  return (
    <>
      {hasThumb && <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} />}
      <span className="flex min-w-0 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          {/* One long word (Norwegian "Diamantarmhevinger") breaks inside the row instead of running under the buttons beside it. */}
          <span className="line-clamp-2 min-w-0 font-medium hyphens-auto max-[359px]:line-clamp-3 [overflow-wrap:anywhere]">{exercise.name}</span>
          {exercise.isCustom && <CustomBadge />}
        </span>
        <span className="text-sm text-muted-foreground">
          {formatMuscleLabel(exercise.group)} · {formatEquipmentLabel(exercise.equipment)}
        </span>
      </span>
    </>
  )
}
