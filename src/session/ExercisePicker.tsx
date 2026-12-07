import { useLiveQuery } from 'dexie-react-hooks'
import { X } from 'lucide-react'
import { useState } from 'react'
import { db } from '@/db/db'
import type { Exercise, MuscleGroup } from '@/db/types'
import { searchExercises } from '@/exercises/exercise-repo'
import GroupChips from '@/exercises/GroupChips'
import { formatMuscleLabel } from '@/exercises/muscles'

interface ExercisePickerProps {
  onPick: (exercise: Exercise) => void
  onClose: () => void
}

export default function ExercisePicker({ onPick, onClose }: ExercisePickerProps) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<MuscleGroup | undefined>()
  const exercises = useLiveQuery(() => searchExercises(db, query, { group }), [query, group])

  return (
    <div role="dialog" aria-label="Pick an exercise" className="fixed inset-0 z-[60] flex flex-col gap-3 overflow-y-auto bg-background p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Add exercise</h2>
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
      {exercises?.length === 0 && <p className="py-8 text-center">No exercises found</p>}
      <ul className="flex flex-col">
        {exercises?.map((exercise) => (
          <li key={exercise.id}>
            <button
              type="button"
              onClick={() => onPick(exercise)}
              className="flex min-h-14 w-full flex-col justify-center border-b border-border py-2 text-left"
            >
              <span className="font-medium">{exercise.name}</span>
              <span className="text-sm text-muted-foreground">
                {formatMuscleLabel(exercise.group)} · {exercise.equipment}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
