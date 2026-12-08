import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Exercise, MuscleGroup } from '@/db/types'
import { ExerciseSectionList, ExerciseSortSelect } from '@/exercises/ExerciseSectionList'
import GroupChips from '@/exercises/GroupChips'
import { formatMuscleLabel } from '@/exercises/muscles'
import { useArrangedExercises } from '@/exercises/use-arranged-exercises'

interface ExercisePickerProps {
  onPick: (exercise: Exercise) => void
  onClose: () => void
  title?: string
  initialGroup?: MuscleGroup
}

export default function ExercisePicker({ onPick, onClose, title = 'Add exercise', initialGroup }: ExercisePickerProps) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<MuscleGroup | undefined>(initialGroup)
  const arranged = useArrangedExercises(query, { group })

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-center bg-background lg:items-center lg:bg-black/60 lg:p-8"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="flex w-full flex-col gap-3 overflow-y-auto bg-background p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] lg:max-h-[85vh] lg:max-w-xl lg:rounded-2xl lg:border lg:border-border lg:p-6 lg:shadow-lg">
        <header className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-full border border-border"
          >
            <X aria-hidden="true" />
          </button>
        </header>
        <input
          type="search"
          aria-label="Search exercises"
          placeholder="Search exercises"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-h-11 rounded-lg border border-border bg-card px-3"
        />
        <GroupChips selected={group} onSelect={setGroup} />
        {arranged && <ExerciseSortSelect sort={arranged.sort} />}
        {arranged && (
          <ExerciseSectionList
            arranged={arranged}
            renderExercise={(exercise) => (
              <button
                type="button"
                onClick={() => onPick(exercise)}
                className="flex min-h-14 w-full flex-col justify-center py-2 text-left"
              >
                <span className="font-medium">{exercise.name}</span>
                <span className="text-sm text-muted-foreground">
                  {formatMuscleLabel(exercise.group)} · {exercise.equipment}
                </span>
              </button>
            )}
          />
        )}
      </div>
    </div>
  )
}
