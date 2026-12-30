import { Disc3, Pin, Plus } from 'lucide-react'
import { confirmAction } from '@/lib/confirm-action'
import { useId, useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { OverflowMenu } from '@/components/OverflowMenu'
import { db } from '@/db/db'
import type { Exercise, SessionExercise, SetEntry, SetType } from '@/db/types'
import { t } from '@/i18n/translate'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { ExerciseRestSelect } from '@/rest-timer/ExerciseRestSelect'
import PlateSheet from '@/plates/PlateSheet'
import { useDraft } from '@/lib/use-draft'
import { cn } from '@/lib/utils'
import { haptic } from '@/lib/haptics'
import { showToast } from '@/lib/toast'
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
import { ExerciseInfoButtons } from '@/exercises/ExerciseInfoButtons'
import type { ExerciseInfoTab } from '@/exercises/ExerciseInfoSheet'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { setFigurePreviewHidden, useIsFigurePreviewHidden } from '@/exercises/figure-preview-setting'
import { readHowToContent } from '@/exercises/how-to-content'
import { FigurePreview } from './FigurePreview'

const TIMED_SET_TYPES = new Set<SetType>(['time', 'distance_time'])
/** The look of the quiet labelled buttons under the exercise name, matching the Muscles button. */
const CHIP_CLASS =
  'relative flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 text-sm font-medium whitespace-nowrap active:bg-muted after:absolute after:inset-x-0 after:-inset-y-0.5'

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
  /** The set to do next in the whole workout; its row is marked when it is in this card. */
  nextSetId?: string
  onSetCompleted?: (set: SetEntry) => void
  onReplace?: () => void
  /** Opens the drag-to-reorder list. Without it the menu offers Move up and Move down. */
  onReorder?: () => void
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
  fieldRef: RefObject<HTMLTextAreaElement>
  /** Runs when the field is left with nothing in it, so the card can fold it away again. */
  onLeftEmpty: () => void
}

function ExerciseNoteField({ sessionExercise, exerciseName, fieldRef, onLeftEmpty }: ExerciseNoteFieldProps) {
  const [draft, setDraft] = useDraft(sessionExercise.note)

  function handleBlur() {
    if (draft !== sessionExercise.note) void setExerciseNote(db, sessionExercise.id, draft)
    if (draft.trim() === '') onLeftEmpty()
  }

  return (
    <textarea
      ref={fieldRef}
      aria-label={t('session.exerciseCard.noteLabel', { name: exerciseName })}
      placeholder={t('session.exerciseCard.notePlaceholder')}
      value={draft}
      rows={2}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={handleBlur}
      className="min-h-11 scroll-mt-24 scroll-mb-24 rounded-lg border border-border bg-background p-3"
    />
  )
}

/** Removes a set and offers to put it back for a few seconds. */
async function removeSetWithUndo(setId: string) {
  const removed = await removeSet(db, setId)
  if (!removed) return
  haptic('light')
  showToast({
    message: t('session.exerciseCard.setRemoved'),
    action: { label: t('session.exerciseCard.undo'), onSelect: () => void restoreSet(db, removed) },
  })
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
  nextSetId,
  onSetCompleted,
  onReplace,
  onReorder,
  rest,
}: ExerciseCardProps) {
  const [isEditingNote, setIsEditingNote] = useState(false)
  const [isPlateSheetOpen, setIsPlateSheetOpen] = useState(false)
  const [infoTab, setInfoTab] = useState<ExerciseInfoTab>()
  const captionId = useId()
  const noteFieldRef = useRef<HTMLTextAreaElement>(null)
  const hasNote = sessionExercise.note.trim() !== ''
  const hasPlates = exercise.equipment === 'barbell' && exercise.setType === 'weight_reps'
  const headingId = `exercise-${sessionExercise.id}`
  const isNoteVisible = isEditingNote || hasNote
  const badges = buildSetBadges(sets)
  const hasFigure = readHowToContent(exercise).hasFigure
  const isFigureHidden = useIsFigurePreviewHidden()
  // Only the exercise you are on shows its drawing, so the workout stays short and the sets stay near the top.
  // The menu's "Show the drawing" / "Hide the drawing" speaks for this card alone and wins over that.
  const [figureChoice, setFigureChoice] = useState<boolean>()
  const isFigurePreviewShown = hasFigure && (figureChoice ?? (!isFigureHidden && sets.some((set) => set.id === nextSetId)))

  async function handleTimedSet(setId: string, durationSec: number) {
    await updateSet(db, setId, { durationSec })
    const toggled = await toggleSetDone(db, setId)
    if (toggled.done) onSetCompleted?.(toggled)
  }

  /** Shows the note field and puts the cursor in it within the same tap, so the phone keyboard opens. */
  function handleEditNote() {
    flushSync(() => setIsEditingNote(true))
    noteFieldRef.current?.focus()
  }

  /** Saves the tick. The row already shows it; `false` tells the row to go back when saving failed. */
  async function handleToggleDone(set: SetEntry): Promise<boolean> {
    unlockRestAudio()
    haptic(set.done ? 'light' : 'success')
    try {
      const toggled = await toggleSetDone(db, set.id)
      if (toggled.done) onSetCompleted?.(toggled)
      return true
    } catch (error) {
      console.error('Saving the set failed', error)
      haptic('warning')
      showToast(t('session.exerciseCard.setNotSaved'))
      return false
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'flex flex-col gap-3 rounded-2xl border border-border bg-card p-3',
        supersetLabel && 'border-l-4 border-l-primary',
      )}
    >
      <header className="flex items-center gap-3">
        {/* The picture and the name open the how-to sheet too. Screen readers and keyboards use the chip below, which does the same. */}
        <div className="relative flex min-w-0 flex-1 items-center gap-3">
          <span className="relative shrink-0">
            <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} className="size-12" />
            <span aria-hidden="true" className="absolute -right-1.5 -bottom-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
              <span className="text-[0.75rem] leading-none font-bold">?</span>
            </span>
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            {supersetLabel && (
              <p className="text-xs font-bold uppercase tracking-wide text-primary">{supersetLabel}</p>
            )}
            <h2 id={headingId} className="text-lg font-bold leading-tight">{exercise.name}</h2>
          </div>
          <button
            type="button"
            data-how-to-header
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setInfoTab('howTo')}
            className="absolute -inset-1 rounded-xl active:bg-foreground/5"
          />
        </div>
        <OverflowMenu
          label={t('session.exerciseMenu.label', { name: exercise.name })}
          title={exercise.name}
          items={[
            { label: t(hasNote ? 'session.exerciseMenu.editNote' : 'session.exerciseMenu.addNote'), onSelect: handleEditNote },
            ...(onReorder
              ? [{ label: t('session.exerciseMenu.reorder'), onSelect: onReorder }]
              : [
                  { label: t('session.exerciseMenu.moveUp'), onSelect: () => void moveExercise(db, sessionExercise.id, 'up') },
                  { label: t('session.exerciseMenu.moveDown'), onSelect: () => void moveExercise(db, sessionExercise.id, 'down') },
                ]),
            ...(canLinkNext
              ? [{ label: t('session.exerciseMenu.supersetWithNext'), onSelect: () => void linkSupersetWithNext(db, sessionExercise.id) }]
              : []),
            ...(supersetLabel
              ? [{ label: t('session.exerciseMenu.leaveSuperset'), onSelect: () => void leaveSuperset(db, sessionExercise.id) }]
              : []),
            ...(hasFigure
              ? [{ label: t(isFigurePreviewShown ? 'session.exerciseMenu.hideFigure' : 'session.exerciseMenu.showFigure'), onSelect: () => setFigureChoice(!isFigurePreviewShown) }]
              : []),
            ...(onReplace ? [{ label: t('session.exerciseMenu.replace'), onSelect: onReplace }] : []),
            { label: t('session.exerciseMenu.remove'), isDestructive: true, onSelect: () => void confirmRemoveExercise(exercise, sessionExercise.id) },
          ]}
        />
      </header>
      {/* The chips wrap: with Plates there are four, and a row that scrolls sideways left the last one half off a phone screen. */}
      <div className="flex flex-wrap items-center gap-1.5">
        <ExerciseInfoButtons exercise={exercise} size="sm" className="contents" openTab={infoTab} onOpenTabChange={setInfoTab}>
          {rest && (
            <ExerciseRestSelect
              exerciseId={exercise.id}
              exerciseName={exercise.name}
              customSec={rest.customSec}
              defaultSec={rest.defaultSec}
            />
          )}
          {hasPlates && (
            <button
              type="button"
              aria-label={t('session.exerciseCard.plates', { name: exercise.name })}
              aria-haspopup="dialog"
              onClick={() => setIsPlateSheetOpen(true)}
              className={CHIP_CLASS}
            >
              <Disc3 aria-hidden="true" className="size-4 text-muted-foreground" />
              {t('session.exerciseCard.platesShort')}
            </button>
          )}
        </ExerciseInfoButtons>
      </div>
      {isFigurePreviewShown && (
        <FigurePreview
          exerciseId={exercise.id}
          exerciseName={exercise.name}
          onOpen={() => setInfoTab('howTo')}
          onHide={() => (figureChoice ? setFigureChoice(false) : setFigurePreviewHidden(true))}
        />
      )}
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
      {isNoteVisible && (
        <ExerciseNoteField
          sessionExercise={sessionExercise}
          exerciseName={exercise.name}
          fieldRef={noteFieldRef}
          onLeftEmpty={() => setIsEditingNote(false)}
        />
      )}
      <div role="table" aria-labelledby={captionId} className="-mx-3 flex flex-col">
        <div id={captionId} className="sr-only">{t('session.exerciseCard.setsCaption', { name: exercise.name })}</div>
        <SetTableHeader setType={exercise.setType} unit={unit} showRpe={showRpe} />
        <div role="rowgroup" className="flex flex-col">
          {sets.map((set, index) => (
            <SetRow
              key={set.id}
              set={set}
              badge={badges[index]}
              setType={exercise.setType}
              unit={unit}
              previous={previousSets[index]}
              onSave={(patch) => void updateSet(db, set.id, patch)}
              onToggleDone={() => handleToggleDone(set)}
              onMove={(direction) => void moveSet(db, set.id, direction)}
              onRemove={() => void removeSetWithUndo(set.id)}
              onKindChange={(kind) => void setSetKind(db, set.id, kind)}
              showRpe={showRpe}
              onRpeChange={(rpe) => void setSetRpe(db, set.id, rpe)}
              describedBy={captionId}
              isNext={set.id === nextSetId}
            />
          ))}
        </div>
      </div>
      {TIMED_SET_TYPES.has(exercise.setType) && onSetCompleted && (
        <SetTimer exerciseName={exercise.name} sets={sets} onComplete={(setId, durationSec) => void handleTimedSet(setId, durationSec)} />
      )}
      <button
        type="button"
        onClick={() => void addSet(db, sessionExercise.id)}
        className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-muted font-semibold"
      >
        <Plus aria-hidden="true" className="size-4" />
        {t('session.exerciseCard.addSet')}
      </button>
    </section>
  )
}
