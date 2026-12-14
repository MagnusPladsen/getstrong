import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PopularExercises } from '@/community/PopularExercises'
import { useCommunityStats } from '@/community/use-community-stats'
import { db } from '@/db/db'
import { ExerciseSummary } from './ExerciseSummary'
import GroupChips from './GroupChips'
import { useGroupFilter } from './use-group-filter'
import { ExerciseSectionList, ExerciseSortSelect } from './ExerciseSectionList'
import { listEquipment } from './exercise-repo'
import { formatEquipmentLabel } from './muscles'
import { useArrangedExercises } from './use-arranged-exercises'

export default function ExerciseListPage() {
  const [query, setQuery] = useState('')
  const groupFilter = useGroupFilter()
  const [equipment, setEquipment] = useState('')
  const arranged = useArrangedExercises(query, { group: groupFilter.group, muscle: groupFilter.muscle, equipment: equipment || undefined })
  const equipmentOptions = useLiveQuery(() => listEquipment(db), [], [])
  const community = useCommunityStats()
  const isUnfiltered = query === '' && !groupFilter.group && !groupFilter.muscle && equipment === ''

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
      <GroupChips filter={groupFilter} />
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
              {formatEquipmentLabel(option)}
            </option>
          ))}
        </select>
        {arranged && <ExerciseSortSelect sort={arranged.sort} hasPopularSort={arranged.hasPopularSort} />}
      </div>
      {community && isUnfiltered && <PopularExercises items={community.exercises} />}
      {arranged && (
        <ExerciseSectionList
          arranged={arranged}
          listClassName="lg:grid lg:grid-cols-2 lg:gap-x-8"
          renderExercise={(exercise) => (
            <Link to={`/exercises/${exercise.id}`} className="flex min-h-16 items-center gap-3 py-2">
              <ExerciseSummary exercise={exercise} />
            </Link>
          )}
        />
      )}
    </main>
  )
}
