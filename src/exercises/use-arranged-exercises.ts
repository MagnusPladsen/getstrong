import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { listTrainedExercises } from '@/progress/progress-data'
import { searchExercises, type ExerciseFilters } from './exercise-repo'
import { arrangeExercises, type ExerciseSection, type ExerciseSort } from './exercise-ordering'
import { getExerciseSort, getFavoriteIds } from './favorites-repo'

export interface ArrangedExercises {
  sections: ExerciseSection[]
  favoriteIds: Set<string>
  sort: ExerciseSort
}

async function loadArrangedExercises(query: string, filters: ExerciseFilters): Promise<ArrangedExercises> {
  const [exercises, favoriteIds, trained, sort] = await Promise.all([
    searchExercises(db, query, filters),
    getFavoriteIds(db),
    listTrainedExercises(db),
    getExerciseSort(db),
  ])
  const usage = new Map(trained.map(({ exerciseId, ...stats }) => [exerciseId, stats]))
  const isSearching = query.trim() !== ''
  return { sections: arrangeExercises(exercises, { favoriteIds, usage, sort, isSearching }), favoriteIds, sort }
}

export function useArrangedExercises(query: string, filters: ExerciseFilters): ArrangedExercises | undefined {
  return useLiveQuery(
    () => loadArrangedExercises(query, filters),
    [query, filters.group, filters.muscle, filters.equipment],
  )
}
