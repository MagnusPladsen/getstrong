import { ExerciseSummary } from '@/exercises/ExerciseSummary'
import { ChevronLeft, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Exercise, MuscleGroup } from '@/db/types'
import { ExerciseInfoSheet } from '@/exercises/ExerciseInfoSheet'
import { hasHowToContent } from '@/exercises/how-to-content'
import { HowToThumb } from '@/exercises/HowToThumb'
import { PictureHowToHint } from '@/exercises/PictureHowToHint'
import ExerciseForm from '@/exercises/ExerciseForm'
import { createCustomExercise, type CustomExerciseInput } from '@/exercises/exercise-repo'
import { NoMatches } from '@/exercises/NoMatches'
import { showToast } from '@/lib/toast'
import { db } from '@/db/db'
import { MUSCLE_GROUPS } from '@/db/types'
import { ExerciseSectionList, ExerciseSortSelect } from '@/exercises/ExerciseSectionList'
import GroupChips from '@/exercises/GroupChips'
import { t } from '@/i18n/translate'
import { useGroupFilter } from '@/exercises/use-group-filter'
import { useArrangedExercises, type ArrangedExercises } from '@/exercises/use-arranged-exercises'
import { SuggestedExercises } from '@/exercises/suggest/SuggestedExercises'
import { PickButton, type PickAction } from './PickButton'
import { useSuggestions, type PickerSuggest } from '@/exercises/suggest/use-suggestions'

interface ExercisePickerProps {
  onPick: (exercise: Exercise) => void
  onClose: () => void
  title?: string
  initialGroup?: MuscleGroup
  /** Left out of the list: the exercise that is being replaced. */
  excludeExerciseId?: string
  /** What a pick does, which the button at the end of each row shows and says: add (the default) or take the place of another exercise. */
  pickAction?: PickAction
  /** What the picker is opened for. When given, a few exercises that fit are offered above the list. */
  suggest?: PickerSuggest
}

function withoutExercise(arranged: ArrangedExercises, exerciseId: string): ArrangedExercises {
  const sections = arranged.sections
    .map((section) => ({ ...section, exercises: section.exercises.filter((exercise) => exercise.id !== exerciseId) }))
    .filter((section) => section.exercises.length > 0)
  return { ...arranged, sections }
}

interface NewExerciseStepProps {
  name: string
  onBack: () => void
  onCreated: (exercise: Exercise) => void
}

/** Makes the exercise that the search did not find, without leaving the picker, and picks it once it is saved. */
function NewExerciseStep({ name, onBack, onCreated }: NewExerciseStepProps) {
  async function handleSubmit(input: CustomExerciseInput) {
    const exercise = await createCustomExercise(db, input)
    showToast(t('exercises.form.created', { name: exercise.name }))
    onCreated(exercise)
  }
  return (
    <>
      <button type="button" onClick={onBack} className="-ml-2 flex min-h-11 items-center gap-1 self-start rounded-full px-2 text-muted-foreground">
        <ChevronLeft aria-hidden="true" className="size-5" />
        {t('session.picker.backToSearch')}
      </button>
      <ExerciseForm
        initialValue={{ name, group: MUSCLE_GROUPS[0], equipment: '', primaryMuscles: [], secondaryMuscles: [], setType: 'weight_reps' }}
        submitLabel={t('session.picker.createAndAdd')}
        onSubmit={handleSubmit}
      />
    </>
  )
}

/** Full-screen list for adding or swapping an exercise. A row picks it; its picture shows how the exercise is done first. */
export default function ExercisePicker({ onPick, onClose, title = t('session.picker.addTitle'), initialGroup, excludeExerciseId, pickAction = 'add', suggest }: ExercisePickerProps) {
  const [query, setQuery] = useState('')
  const [hasMouse] = useState(() => window.matchMedia?.('(pointer: fine)').matches ?? false)
  const groupFilter = useGroupFilter(initialGroup)
  const allArranged = useArrangedExercises(query, { group: groupFilter.group, muscle: groupFilter.muscle })
  const arranged = allArranged && excludeExerciseId ? withoutExercise(allArranged, excludeExerciseId) : allArranged

  const suggestions = useSuggestions(suggest)
  // Suggestions are for the picker as it opened: a search or another muscle filter is the person looking for something else.
  const isBrowsing = query.trim() === '' && groupFilter.group === initialGroup && groupFilter.muscle === undefined

  /** Set while the person makes a new exercise from a search that found nothing. */
  const [newExerciseName, setNewExerciseName] = useState<string>()
  const [infoExercise, setInfoExercise] = useState<Exercise | undefined>()
  const isInfoOpenRef = useRef(false)

  function clearFilters() {
    setQuery('')
    groupFilter.selectGroup(undefined)
  }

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

  // In the page itself, not inside whatever opened it: the workout drawer is its own layer with its own sizes,
  // and the picker must cover it, the rest countdown and the status bar area like any full-screen page.
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex justify-center bg-background lg:items-center lg:bg-black/60 lg:p-8"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="flex w-full flex-col gap-3 overflow-y-auto bg-background p-4 pt-[calc(1rem+var(--gs-safe-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] lg:max-h-[85vh] lg:max-w-xl lg:rounded-2xl lg:border lg:border-border lg:p-6 lg:shadow-lg">
        <header className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{newExerciseName === undefined ? title : t('exercises.form.newTitle')}</h2>
          <button
            type="button"
            aria-label={t('session.picker.close')}
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-full border border-border"
          >
            <X aria-hidden="true" />
          </button>
        </header>
        {newExerciseName === undefined ? (
          <>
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
        {arranged && suggestions && arranged.sections.length > 0 && <PictureHowToHint />}
        {/* The suggestions and the list wait for each other, so both appear in one go and nothing moves under a thumb. */}
        {suggest && suggestions && arranged && isBrowsing && (
          <SuggestedExercises suggestions={suggestions} context={suggest.kind} pickAction={pickAction} onPick={onPick} onShowHowTo={setInfoExercise} />
        )}
        {arranged && suggestions && (
          <ExerciseSectionList
            arranged={arranged}
            emptyState={<NoMatches query={query} onClear={clearFilters} onSearchAll={groupFilter.group ? () => groupFilter.selectGroup(undefined) : undefined} onCreate={setNewExerciseName} />}
            renderExercise={(exercise) => {
              // The picture opens the how-to sheet and never picks; the rest of the row picks.
              const hasHowTo = hasHowToContent(exercise)
              return (
                <div className="flex items-stretch">
                  {hasHowTo && <HowToThumb exercise={exercise} onOpen={setInfoExercise} />}
                  <button type="button" onClick={() => onPick(exercise)} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 text-left active:opacity-70">
                    <ExerciseSummary exercise={exercise} hasThumb={!hasHowTo} />
                  </button>
                </div>
              )
            }}
            renderTrailing={(exercise) => <PickButton exercise={exercise} action={pickAction} onPick={onPick} />}
          />
        )}
          </>
        ) : (
          <NewExerciseStep name={newExerciseName} onBack={() => setNewExerciseName(undefined)} onCreated={onPick} />
        )}
      </div>
      {infoExercise && <ExerciseInfoSheet exercise={infoExercise} initialTab="howTo" onClose={() => setInfoExercise(undefined)} />}
    </div>,
    document.body,
  )
}
