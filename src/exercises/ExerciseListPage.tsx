import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import type { MuscleGroup } from '@/db/types'
import GroupChips from './GroupChips'
import { ExerciseSectionList, ExerciseSortSelect } from './ExerciseSectionList'
import { listEquipment } from './exercise-repo'
import { formatMuscleLabel } from './muscles'
import { useArrangedExercises } from './use-arranged-exercises'

export default function ExerciseListPage() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<MuscleGroup | undefined>()
  const [equipment, setEquipment] = useState('')
  const arranged = useArrangedExercises(query, { group, equipment: equipment || undefined })
  const equipmentOptions = useLiveQuery(() => listEquipment(db), [], [])

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4 lg:max-w-4xl">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Exercises</h1>
        <Link
          to="/exercises/new"
          aria-label="New exercise"
          className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground"
        >
          <Plus aria-hidden="true" />
        </Link>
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
      <div className="grid grid-cols-2 gap-2">
        <select
          aria-label="Equipment"
          value={equipment}
          onChange={(event) => setEquipment(event.target.value)}
          className="min-h-11 rounded-lg border border-border bg-card px-3"
        >
          <option value="">All equipment</option>
          {equipmentOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        {arranged && <ExerciseSortSelect sort={arranged.sort} />}
      </div>
      {arranged && (
        <ExerciseSectionList
          arranged={arranged}
          listClassName="lg:grid lg:grid-cols-2 lg:gap-x-8"
          renderExercise={(exercise) => (
            <Link to={`/exercises/${exercise.id}`} className="flex min-h-14 flex-col justify-center py-2">
              <span className="font-medium">{exercise.name}</span>
              <span className="text-sm text-muted-foreground">
                {formatMuscleLabel(exercise.group)} · {exercise.equipment}
              </span>
            </Link>
          )}
        />
      )}
    </main>
  )
}
