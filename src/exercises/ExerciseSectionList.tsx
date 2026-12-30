import { Archive, Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { cn } from '@/lib/utils'
import { EXERCISE_SORTS, type ExerciseSort } from './exercise-ordering'
import { setExerciseSort, toggleFavorite } from './favorites-repo'
import type { ArrangedExercises } from './use-arranged-exercises'
import { t } from '@/i18n/translate'

interface ExerciseSectionListProps {
  arranged: ArrangedExercises
  renderExercise: (exercise: Exercise) => ReactNode
  /** What comes after the star, at the far right of a row: the picker's add button. */
  renderTrailing?: (exercise: Exercise) => ReactNode
  listClassName?: string
  /** When set, your own exercises can be swiped left to archive them. The word is shown in the red area. */
  swipeToArchive?: { label: string; onArchive: (exercise: Exercise) => void | Promise<void> }
  /** Shown in place of the plain "No exercises found" line when nothing matches. */
  emptyState?: ReactNode
}

function FavoriteButton({ exercise, isFavorite }: { exercise: Exercise; isFavorite: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-label={t('exercises.list.favourite', { name: exercise.name })}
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
      aria-label={t('exercises.list.sortLabel')}
      value={sort}
      onChange={(event) => void setExerciseSort(db, event.target.value as ExerciseSort)}
      className="min-h-11 rounded-lg border border-border bg-card px-3"
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {t('exercises.list.sortOption', { sort: t(`exercises.sorts.${option}`) })}
        </option>
      ))}
    </select>
  )
}

export function ExerciseSectionList({ arranged, renderExercise, renderTrailing, listClassName, swipeToArchive, emptyState }: ExerciseSectionListProps) {
  if (arranged.sections.length === 0) return emptyState ?? <p className="py-8 text-center">{t('exercises.list.empty')}</p>
  return arranged.sections.map((section) => (
    <section key={section.key} aria-label={section.title || t('exercises.title')} className="flex flex-col">
      {section.title && <h2 className="pt-2 text-sm font-semibold text-muted-foreground">{section.title}</h2>}
      <ul className={cn('flex flex-col', listClassName)}>
        {section.exercises.map((exercise) => {
          const row = (
            <>
              <div className="min-w-0 flex-1">{renderExercise(exercise)}</div>
              <FavoriteButton exercise={exercise} isFavorite={arranged.favoriteIds.has(exercise.id)} />
              {renderTrailing?.(exercise)}
            </>
          )
          if (!swipeToArchive || !exercise.isCustom) {
            return (
              <li key={exercise.id} className="flex items-center border-b border-border">
                {row}
              </li>
            )
          }
          return (
            <SwipeToDelete key={exercise.id} as="li" onDelete={() => swipeToArchive.onArchive(exercise)} label={swipeToArchive.label} icon={Archive} className="border-b border-border">
              <div className="flex items-center bg-background">{row}</div>
            </SwipeToDelete>
          )
        })}
      </ul>
    </section>
  ))
}
