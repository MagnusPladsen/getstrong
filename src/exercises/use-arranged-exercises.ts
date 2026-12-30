import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { listTrainedExercises } from '@/progress/progress-data'
import { useEffect, useState } from 'react'
import { getLocale } from '@/i18n/locale-store'
import { loadEnglishNamesForSearch } from './english-names'
import { findExercises, type EnglishNames, type ExerciseFilters } from './exercise-repo'
import { arrangeExercises, type ExerciseSection, type ExerciseSort } from './exercise-ordering'
import { getExerciseSort, getFavoriteIds } from './favorites-repo'
import { exerciseRanks, getCommunityStats } from '@/community/community-stats'

export interface ArrangedExercises {
  sections: ExerciseSection[]
  favoriteIds: Set<string>
  sort: ExerciseSort
  hasPopularSort: boolean
}

async function loadArrangedExercises(query: string, filters: ExerciseFilters, englishNames: EnglishNames | undefined): Promise<ArrangedExercises> {
  const [found, favoriteIds, trained, sort, community] = await Promise.all([
    findExercises(db, query, filters, englishNames),
    getFavoriteIds(db),
    listTrainedExercises(db),
    getExerciseSort(db),
    getCommunityStats(db),
  ])
  const usage = new Map(trained.map(({ exerciseId, ...stats }) => [exerciseId, stats]))
  const isSearching = query.trim() !== ''
  const popularRanks = exerciseRanks(community)
  const sections = arrangeExercises(found.exercises, { favoriteIds, usage, sort, isSearching, popularRanks, englishMatchIds: found.englishMatchIds })
  return { sections, favoriteIds, sort, hasPopularSort: popularRanks.size > 0 }
}

/**
 * The English names for the search, read outside the live query: waiting for a file in the middle of one
 * would stop it from noticing later changes to the exercises.
 */
function useEnglishNamesForSearch(): EnglishNames | undefined {
  const [englishNames, setEnglishNames] = useState<EnglishNames>()
  useEffect(() => {
    let isCurrent = true
    loadEnglishNamesForSearch(getLocale())
      .then((names) => isCurrent && setEnglishNames(names))
      .catch((error: unknown) => console.error('English exercise names failed to load', error))
    return () => {
      isCurrent = false
    }
  }, [])
  return englishNames
}

export function useArrangedExercises(query: string, filters: ExerciseFilters): ArrangedExercises | undefined {
  const englishNames = useEnglishNamesForSearch()
  return useLiveQuery(
    () => loadArrangedExercises(query, filters, englishNames),
    [query, filters.group, filters.muscle, filters.equipment, englishNames],
  )
}
