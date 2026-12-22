import { Disc3, Info, Pin, Plus } from 'lucide-react'
import { confirmAction } from '@/lib/confirm-action'
import { Link } from 'react-router'
import { useEffect, useId, useState } from 'react'
import { OverflowMenu } from '@/components/OverflowMenu'
import { db } from '@/db/db'
import type { Exercise, SessionExercise, SetEntry, SetType } from '@/db/types'
import { t } from '@/i18n/translate'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { ExerciseRestSelect } from '@/rest-timer/ExerciseRestSelect'
import PlateSheet from '@/plates/PlateSheet'
import { useDraft } from '@/lib/use-draft'
import { cn } from '@/lib/utils'
import { unlockRestAudio } from '@/rest-timer/rest-alert'
import { setExerciseNote } from './notes-repo'
import type { Suggestion } from './progression'
import { ProgressionHint } from './ProgressionHint'
import {
  addSet,
  moveExercise,
  moveSet,
  removeExerciseFromSession,
  removeSet,
  restoreSet,
  leaveSuperset,
  linkSupersetWithNext,
  setSetKind,
  setSetRpe,
  toggleSetDone,
  updateSet,
} from './session-repo'
import { buildSetBadges } from './set-kind'
import SetRow, { SetTableHeader } from './SetRow'
import { SetTimer } from './SetTimer'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'

const TIMED_SET_TYPES = new Set<SetType>(['time', 'distance_time'])

interface ExerciseCardProps {
  sessionExercise: SessionExercise
  exercise: Exercise
  sets: SetEntry[]
  previousSets: SetEntry[]
  stickyNote: string
  suggestion?: Suggestion
  unit: WeightUnit
  showRpe?: boolean
  supersetLabel?: string
  canLinkNext?: boolean
  onSetCompleted?: (set: SetEntry) => void
  onReplace?: () => void
  rest?: { customSec?: number; defaultSec: number }
}

function StickyNoteBanner({ text }: { text: string }) {
  return (
    <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
      <Pin aria-label={t('session.exerciseCard.stickyNote')} className="mt-0.5 size-4 shrink-0 text-primary" />
      <span className="whitespace-pre-wrap">{text}</span>
    </p>
  )
}

interface ExerciseNoteFieldProps {
  sessionExercise: SessionExercise
  exerciseName: string
}

function ExerciseNoteField({ sessionExercise, exerciseName }: ExerciseNoteFieldProps) {
  const [draft, setDraft] = useDraft(sessionExercise.note)

  function handleBlur() {
    if (draft !== sessionExercise.note) void setExerciseNote(db, sessionExercise.id, draft)
  }

  return (
    <textarea
      aria-label={t('session.exerciseCard.noteLabel', { name: exerciseName })}
      placeholder={t('session.exerciseCard.notePlaceholder')}
      value={draft}
      rows={2}
      autoFocus={sessionExercise.note === ''}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={handleBlur}
      className="min-h-11 rounded-lg border border-border bg-background p-3"
    />
  )
}

const UNDO_WINDOW_MS = 6000

function useUndoableRemoval() {
  const [removedSet, setRemovedSet] = useState<SetEntry | undefined>()
  useEffect(() => {
    if (!removedSet) return
    const timeout = setTimeout(() => setRemovedSet(undefined), UNDO_WINDOW_MS)
    return () => clearTimeout(timeout)
  }, [removedSet])
  return [removedSet, setRemovedSet] as const
}

function findPlateWeightKg(sets: SetEntry[]): number {
  const working = sets.filter((set) => set.kind !== 'warmup' && set.weightKg !== undefined)
  const next = working.find((set) => !set.done) ?? working.at(-1)
  return next?.weightKg ?? 0
}

async function confirmRemoveExercise(exercise: Exercise, sessionExerciseId: string) {
  const isConfirmed = await confirmAction({
    title: t('session.removeExerciseDialog.title', { name: exercise.name }),
    message: t('session.removeExerciseDialog.message'),
    confirmLabel: t('session.removeExerciseDialog.confirm'),
  })
  if (isConfirmed) await removeExerciseFromSession(db, sessionExerciseId)
}

export default function ExerciseCard({
  sessionExercise,
  exercise,
  sets,
  previousSets,
  stickyNote,
  suggestion,
  unit,
  showRpe = false,
  supersetLabel,
  canLinkNext = false,
  onSetCompleted,
  onReplace,
  rest,
}: ExerciseCardProps) {
  const [isEditingNote, setIsEditingNote] = useState(false)
  const [isPlateSheetOpen, setIsPlateSheetOpen] = useState(false)
  const [removedSet, setRemovedSet] = useUndoableRemoval()
  const captionId = useId()
  const hasPlates = exercise.equipment === 'barbell' && exercise.setType === 'weight_reps'
  const headingId = `exercise-${sessionExercise.id}`
  const isNoteVisible = isEditingNote || sessionExercise.note.trim() !== ''
  const badges = buildSetBadges(sets)

  async function handleTimedSet(setId: string, durationSec: number) {
    await updateSet(db, setId, { durationSec })
    const toggled = await toggleSetDone(db, setId)
    if (toggled.done) onSetCompleted?.(toggled)
  }

  async function handleToggleDone(setId: string) {
    unlockRestAudio()
    const toggled = await toggleSetDone(db, setId)
    if (toggled.done) onSetCompleted?.(toggled)
  }

  const lastSpace = exercise.name.lastIndexOf(' ')
  const nameStart = exercise.name.slice(0, lastSpace + 1)
  const nameEnd = exercise.name.slice(lastSpace + 1)
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'flex flex-col gap-3 rounded-xl border border-border bg-card p-3',
        supersetLabel && 'border-l-4 border-l-primary',
      )}
    >
      <header className="flex items-start gap-3">
        <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} className="size-12" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {supersetLabel && (
            <p className="text-xs font-bold uppercase tracking-wide text-primary">{supersetLabel}</p>
          )}
          <h2 id={headingId} className="text-lg font-bold text-primary">
            <Link
              to={`/exercises/${exercise.id}`}
              className="underline-offset-4 hover:underline"
            >
              {nameStart}
              <span className="whitespace-nowrap">
                {nameEnd}
                <Info aria-hidden="true" className="ml-1.5 inline size-4 align-[-2px] opacity-70" />
              </span>
            </Link>
          </h2>
          {rest && (
            <ExerciseRestSelect
              exerciseId={exercise.id}
              exerciseName={exercise.name}
              customSec={rest.customSec}
              defaultSec={rest.defaultSec}
            />
          )}
        </div>
        <div className="flex items-center">
          {hasPlates && (
            <button
              type="button"
              aria-label={t('session.exerciseCard.plates', { name: exercise.name })}
              onClick={() => setIsPlateSheetOpen(true)}
              className="flex size-11 items-center justify-center rounded-full text-muted-foreground"
            >
              <Disc3 aria-hidden="true" className="size-5" />
            </button>
          )}
          <OverflowMenu
            label={t('session.exerciseMenu.label', { name: exercise.name })}
            items={[
              { label: t('session.exerciseMenu.moveUp'), onSelect: () => void moveExercise(db, sessionExercise.id, 'up') },
              { label: t('session.exerciseMenu.moveDown'), onSelect: () => void moveExercise(db, sessionExercise.id, 'down') },
              { label: t('session.exerciseMenu.editNote'), onSelect: () => setIsEditingNote(true) },
              ...(canLinkNext
                ? [{ label: t('session.exerciseMenu.supersetWithNext'), onSelect: () => void linkSupersetWithNext(db, sessionExercise.id) }]
                : []),
              ...(supersetLabel
                ? [{ label: t('session.exerciseMenu.leaveSuperset'), onSelect: () => void leaveSuperset(db, sessionExercise.id) }]
                : []),
              ...(onReplace ? [{ label: t('session.exerciseMenu.replace'), onSelect: onReplace }] : []),
              { label: t('session.exerciseMenu.remove'), onSelect: () => void confirmRemoveExercise(exercise, sessionExercise.id) },
            ]}
          />
        </div>
      </header>
      {isPlateSheetOpen && (
        <PlateSheet
          initialWeight={kgToDisplay(findPlateWeightKg(sets), unit)}
          unit={unit}
          onClose={() => setIsPlateSheetOpen(false)}
        />
      )}
      {stickyNote.trim() !== '' && <StickyNoteBanner text={stickyNote} />}
      {suggestion && (
        <ProgressionHint suggestion={suggestion} exercise={exercise} sessionExerciseId={sessionExercise.id} unit={unit} />
      )}
      {isNoteVisible && <ExerciseNoteField sessionExercise={sessionExercise} exerciseName={exercise.name} />}
      <table className="w-full table-fixed border-collapse">
        <caption id={captionId} className="sr-only">{t('session.exerciseCard.setsCaption', { name: exercise.name })}</caption>
        <SetTableHeader setType={exercise.setType} unit={unit} showRpe={showRpe} />
        <tbody>
          {sets.map((set, index) => (
            <SetRow
              key={set.id}
              set={set}
              badge={badges[index]}
              setType={exercise.setType}
              unit={unit}
              previous={previousSets[index]}
              onSave={(patch) => void updateSet(db, set.id, patch)}
              onToggleDone={() => void handleToggleDone(set.id)}
              onMove={(direction) => void moveSet(db, set.id, direction)}
              onRemove={() => void removeSet(db, set.id).then(setRemovedSet)}
              onKindChange={(kind) => void setSetKind(db, set.id, kind)}
              showRpe={showRpe}
              onRpeChange={(rpe) => void setSetRpe(db, set.id, rpe)}
              describedBy={captionId}
            />
          ))}
        </tbody>
      </table>
      {removedSet && (
        <div role="status" className="flex min-h-11 items-center justify-between rounded-lg bg-muted px-3 text-sm">
          {t('session.exerciseCard.setRemoved', { number: removedSet.order + 1 })}
          <button
            type="button"
            onClick={() => {
              void restoreSet(db, removedSet)
              setRemovedSet(undefined)
            }}
            className="min-h-11 px-2 font-semibold text-primary"
          >
            {t('session.exerciseCard.undo')}
          </button>
        </div>
      )}
      {TIMED_SET_TYPES.has(exercise.setType) && onSetCompleted && (
        <SetTimer exerciseName={exercise.name} sets={sets} onComplete={(setId, durationSec) => void handleTimedSet(setId, durationSec)} />
      )}
      <button
        type="button"
        onClick={() => void addSet(db, sessionExercise.id)}
        className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-muted font-medium"
      >
        <Plus aria-hidden="true" className="size-4" />
        {t('session.exerciseCard.addSet')}
      </button>
    </section>
  )
}
