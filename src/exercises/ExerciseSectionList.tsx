import { Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { cn } from '@/lib/utils'
import { EXERCISE_SORT_LABELS, EXERCISE_SORTS, type ExerciseSort } from './exercise-ordering'
import { setExerciseSort, toggleFavorite } from './favorites-repo'
import type { ArrangedExercises } from './use-arranged-exercises'

interface ExerciseSectionListProps {
  arranged: ArrangedExercises
  renderExercise: (exercise: Exercise) => ReactNode
  listClassName?: string
}

function FavoriteButton({ exercise, isFavorite }: { exercise: Exercise; isFavorite: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-label={`Favourite ${exercise.name}`}
      onClick={() => void toggleFavorite(db, exercise.id)}
      className="flex size-11 shrink-0 items-center justify-center rounded-full"
    >
      <Star aria-hidden="true" className={cn('size-5', isFavorite ? 'fill-primary text-primary' : 'text-muted-foreground')} />
    </button>
  )
}

/** The Popular option only shows once community stats exist. */
export function ExerciseSortSelect({ sort, hasPopularSort }: { sort: ExerciseSort; hasPopularSort: boolean }) {
  const options = EXERCISE_SORTS.filter((option) => option !== 'popular' || hasPopularSort || sort === 'popular')
  return (
    <select
      aria-label="Sort exercises"
      value={sort}
      onChange={(event) => void setExerciseSort(db, event.target.value as ExerciseSort)}
      className="min-h-11 rounded-lg border border-border bg-card px-3"
    >
      {options.map((option) => (
        <option key={option} value={option}>
          Sort: {EXERCISE_SORT_LABELS[option]}
        </option>
      ))}
    </select>
  )
}

export function ExerciseSectionList({ arranged, renderExercise, listClassName }: ExerciseSectionListProps) {
  if (arranged.sections.length === 0) return <p className="py-8 text-center">No exercises found</p>
  return arranged.sections.map((section) => (
    <section key={section.key} aria-label={section.title || 'Exercises'} className="flex flex-col">
      {section.title && <h2 className="pt-2 text-sm font-semibold text-muted-foreground">{section.title}</h2>}
      <ul className={cn('flex flex-col', listClassName)}>
        {section.exercises.map((exercise) => (
          <li key={exercise.id} className="flex items-center gap-1 border-b border-border">
            <div className="min-w-0 flex-1">{renderExercise(exercise)}</div>
            <FavoriteButton exercise={exercise} isFavorite={arranged.favoriteIds.has(exercise.id)} />
          </li>
        ))}
      </ul>
    </section>
  ))
}
