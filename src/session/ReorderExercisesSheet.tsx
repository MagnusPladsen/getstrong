import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import type { Exercise, SessionExercise } from '@/db/types'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { SortableList } from '@/gestures/SortableList'
import { t } from '@/i18n/translate'
import { reorderExercise } from './session-repo'

interface ReorderEntry {
  sessionExercise: SessionExercise
  exercise: Exercise
}

interface ReorderExercisesSheetProps {
  sessionId: string
  entries: ReorderEntry[]
  onClose: () => void
}

/** The workout's exercises as a short list you drag into a new order. */
export function ReorderExercisesSheet({ sessionId, entries, onClose }: ReorderExercisesSheetProps) {
  return (
    <BottomSheet title={t('session.reorder.title')} onClose={onClose}>
      <p className="text-sm text-muted-foreground">{t('session.reorder.hint')}</p>
      <SortableList
        items={entries}
        getKey={(entry) => entry.sessionExercise.id}
        getLabel={(entry) => t('session.reorder.move', { name: entry.exercise.name })}
        onReorder={(fromIndex, toIndex) => void reorderExercise(db, sessionId, fromIndex, toIndex)}
        ariaLabel={t('session.reorder.title')}
        className="flex flex-col gap-2"
        itemClassName="rounded-2xl"
        renderItem={(entry, handle) => (
          <div className="flex min-h-14 items-center gap-3 rounded-2xl bg-card py-1 pl-2 pr-1">
            <ExerciseThumb exerciseId={entry.exercise.id} name={entry.exercise.name} muscles={entry.exercise.primaryMuscles} className="size-10" />
            <span className="min-w-0 flex-1 font-medium">{entry.exercise.name}</span>
            {handle}
          </div>
        )}
      />
      <button type="button" onClick={onClose} className="min-h-12 rounded-2xl bg-primary font-bold text-primary-foreground">
        {t('session.reorder.done')}
      </button>
    </BottomSheet>
  )
}
