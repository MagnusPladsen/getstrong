import { ExerciseSummary } from '@/exercises/ExerciseSummary'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Exercise, MuscleGroup } from '@/db/types'
import { ExerciseSectionList, ExerciseSortSelect } from '@/exercises/ExerciseSectionList'
import GroupChips from '@/exercises/GroupChips'
import { t } from '@/i18n/translate'
import { useGroupFilter } from '@/exercises/use-group-filter'
import { useArrangedExercises } from '@/exercises/use-arranged-exercises'

interface ExercisePickerProps {
  onPick: (exercise: Exercise) => void
  onClose: () => void
  title?: string
  initialGroup?: MuscleGroup
}

export default function ExercisePicker({ onPick, onClose, title = t('session.picker.addTitle'), initialGroup }: ExercisePickerProps) {
  const [query, setQuery] = useState('')
  const [hasMouse] = useState(() => window.matchMedia?.('(pointer: fine)').matches ?? false)
  const groupFilter = useGroupFilter(initialGroup)
  const arranged = useArrangedExercises(query, { group: groupFilter.group, muscle: groupFilter.muscle })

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
              <button
                type="button"
                onClick={() => onPick(exercise)}
                className="flex min-h-16 w-full items-center gap-3 py-2 text-left"
              >
                <ExerciseSummary exercise={exercise} />
              </button>
            )}
          />
        )}
      </div>
    </div>
  )
}
