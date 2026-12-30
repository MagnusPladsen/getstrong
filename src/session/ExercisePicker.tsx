import { ExerciseSummary } from '@/exercises/ExerciseSummary'
import { BookOpen, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Exercise, MuscleGroup } from '@/db/types'
import { ExerciseInfoSheet } from '@/exercises/ExerciseInfoSheet'
import { ExerciseSectionList, ExerciseSortSelect } from '@/exercises/ExerciseSectionList'
import GroupChips from '@/exercises/GroupChips'
import { t } from '@/i18n/translate'
import { useGroupFilter } from '@/exercises/use-group-filter'
import { useArrangedExercises, type ArrangedExercises } from '@/exercises/use-arranged-exercises'

interface ExercisePickerProps {
  onPick: (exercise: Exercise) => void
  onClose: () => void
  title?: string
  initialGroup?: MuscleGroup
  /** Left out of the list: the exercise that is being replaced. */
  excludeExerciseId?: string
}

function withoutExercise(arranged: ArrangedExercises, exerciseId: string): ArrangedExercises {
  const sections = arranged.sections
    .map((section) => ({ ...section, exercises: section.exercises.filter((exercise) => exercise.id !== exerciseId) }))
    .filter((section) => section.exercises.length > 0)
  return { ...arranged, sections }
}

/** A small labelled pill that opens the how-to sheet, so it is clear what the tap shows before you pick. */
function AboutButton({ exercise, onOpen }: { exercise: Exercise; onOpen: () => void }) {
  return (
    <button
      type="button"
      aria-label={t('exercises.info.about', { name: exercise.name })}
      aria-haspopup="dialog"
      onClick={onOpen}
      className="group flex min-h-11 shrink-0 items-center"
    >
      <span className="flex h-9 items-center gap-1 rounded-full border border-border bg-secondary px-2.5 text-xs font-medium whitespace-nowrap group-active:bg-muted">
        <BookOpen aria-hidden="true" className="size-4 text-primary" />
        {t('exercises.info.howTo')}
      </span>
    </button>
  )
}

/** Full-screen list for adding or swapping an exercise. A row picks it; the info button shows what it is first. */
export default function ExercisePicker({ onPick, onClose, title = t('session.picker.addTitle'), initialGroup, excludeExerciseId }: ExercisePickerProps) {
  const [query, setQuery] = useState('')
  const [hasMouse] = useState(() => window.matchMedia?.('(pointer: fine)').matches ?? false)
  const groupFilter = useGroupFilter(initialGroup)
  const allArranged = useArrangedExercises(query, { group: groupFilter.group, muscle: groupFilter.muscle })
  const arranged = allArranged && excludeExerciseId ? withoutExercise(allArranged, excludeExerciseId) : allArranged

  const [infoExercise, setInfoExercise] = useState<Exercise | undefined>()
  const isInfoOpenRef = useRef(false)
  useEffect(() => {
    isInfoOpenRef.current = infoExercise !== undefined
  }, [infoExercise])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isInfoOpenRef.current) onClose()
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
            aria-label={t('session.picker.close')}
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-full border border-border"
          >
            <X aria-hidden="true" />
          </button>
        </header>
        <input
          type="search"
          autoFocus={hasMouse}
          aria-label={t('session.picker.search')}
          placeholder={t('session.picker.search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-h-11 rounded-lg border border-border bg-card px-3"
        />
        <GroupChips filter={groupFilter} />
        {arranged && <ExerciseSortSelect sort={arranged.sort} hasPopularSort={arranged.hasPopularSort} />}
        {arranged && (
          <ExerciseSectionList
            arranged={arranged}
            renderExercise={(exercise) => (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onPick(exercise)}
                  className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 text-left"
                >
                  <ExerciseSummary exercise={exercise} />
                </button>
                <AboutButton exercise={exercise} onOpen={() => setInfoExercise(exercise)} />
              </div>
            )}
          />
        )}
      </div>
      {infoExercise && <ExerciseInfoSheet exercise={infoExercise} initialTab="howTo" onClose={() => setInfoExercise(undefined)} />}
    </div>
  )
}
