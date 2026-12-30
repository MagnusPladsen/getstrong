import type { Exercise } from '@/db/types'
import { t } from '@/i18n/translate'

export const EXERCISE_SORTS = ['name', 'mostUsed', 'lastUsed', 'popular'] as const
export type ExerciseSort = (typeof EXERCISE_SORTS)[number]

export const RECENT_LIMIT = 6

export interface ExerciseUsage {
  sessionCount: number
  lastDate: number
}

export interface ExerciseSection {
  key: 'favorites' | 'recent' | 'all'
  title: string
  exercises: Exercise[]
}

interface ArrangeOptions {
  favoriteIds: ReadonlySet<string>
  usage: ReadonlyMap<string, ExerciseUsage>
  sort: ExerciseSort
  isSearching: boolean
  /** Community rank per exercise id, 1 = most popular. */
  popularRanks?: ReadonlyMap<string, number>
  /** Search results found only by their English name: kept after the ones whose shown name matched. */
  englishMatchIds?: ReadonlySet<string>
}

function byName(first: Exercise, second: Exercise): number {
  return first.name.localeCompare(second.name)
}

function compareBy(usage: ReadonlyMap<string, ExerciseUsage>, field: keyof ExerciseUsage) {
  return (first: Exercise, second: Exercise) =>
    (usage.get(second.id)?.[field] ?? 0) - (usage.get(first.id)?.[field] ?? 0) || byName(first, second)
}

function byPopularity(ranks: ReadonlyMap<string, number>) {
  return (first: Exercise, second: Exercise) =>
    (ranks.get(first.id) ?? Infinity) - (ranks.get(second.id) ?? Infinity) || byName(first, second)
}

function sortRest(exercises: Exercise[], { usage, sort, isSearching, popularRanks = new Map() }: ArrangeOptions): Exercise[] {
  if (sort === 'popular' && !isSearching) return [...exercises].sort(byPopularity(popularRanks))
  if (sort === 'lastUsed') return [...exercises].sort(compareBy(usage, 'lastDate'))
  if (sort === 'mostUsed' || isSearching) return [...exercises].sort(compareBy(usage, 'sessionCount'))
  return [...exercises].sort(byName)
}

/** Sorts the list, with any exercises found only by their English name after the rest. */
function sortRanked(exercises: Exercise[], options: ArrangeOptions): Exercise[] {
  const englishIds = options.englishMatchIds
  if (!englishIds || englishIds.size === 0) return sortRest(exercises, options)
  return [
    ...sortRest(exercises.filter((exercise) => !englishIds.has(exercise.id)), options),
    ...sortRest(exercises.filter((exercise) => englishIds.has(exercise.id)), options),
  ]
}

export function arrangeExercises(exercises: Exercise[], options: ArrangeOptions): ExerciseSection[] {
  const favorites = exercises.filter((exercise) => options.favoriteIds.has(exercise.id)).sort(byName)
  const others = exercises.filter((exercise) => !options.favoriteIds.has(exercise.id))
  const recent = options.isSearching
    ? []
    : others
        .filter((exercise) => options.usage.has(exercise.id))
        .sort(compareBy(options.usage, 'lastDate'))
        .slice(0, RECENT_LIMIT)
  const recentIds = new Set(recent.map((exercise) => exercise.id))
  const rest = sortRanked(
    others.filter((exercise) => !recentIds.has(exercise.id)),
    options,
  )
  const sections: ExerciseSection[] = [
    { key: 'favorites', title: t('exercises.sections.favourites'), exercises: favorites },
    { key: 'recent', title: t('exercises.sections.recent'), exercises: recent },
    { key: 'all', title: favorites.length + recent.length > 0 ? t('exercises.sections.all') : '', exercises: rest },
  ]
  return sections.filter((section) => section.exercises.length > 0)
}
