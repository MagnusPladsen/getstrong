import { useLiveQuery } from 'dexie-react-hooks'
import { useId, useState, type ReactNode } from 'react'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import {
  automaticChoice,
  NEW_EXERCISE,
  type ImportedExerciseSummary,
  type ImportOptions,
  type ImportPlan,
} from '@/import/import-workouts'
import { t, type TranslationKey } from '@/i18n/translate'

const MATCH_LABELS: Record<'sure' | 'likely' | 'none', TranslationKey> = {
  sure: 'settings.importReview.matchSure',
  likely: 'settings.importReview.matchLikely',
  none: 'settings.importReview.matchNone',
}
const NEEDS_CHECK_FIRST = { none: 0, likely: 1, sure: 2 } as const

interface DialogFrameProps {
  title: string
  children: ReactNode
  footer: ReactNode
  /** Called when the sheet is pulled down or tapped outside. Leave it out when closing must be a clear choice. */
  onDismiss?: () => void
}

/** A bottom sheet with a scrolling middle and buttons that stay in view. */
function DialogFrame({ title, children, footer, onDismiss }: DialogFrameProps) {
  return (
    <BottomSheet
      labelledBy="import-dialog-title"
      onClose={onDismiss ?? (() => undefined)}
      isDismissable={onDismiss !== undefined}
      className="max-h-[88dvh] max-w-lg gap-0 overflow-hidden px-0 pb-[env(safe-area-inset-bottom)] lg:pb-0"
    >
      <h2 id="import-dialog-title" className="px-4 text-xl font-bold">
        {title}
      </h2>
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain p-4">{children}</div>
      <div className="flex shrink-0 gap-2 border-t border-border p-4">{footer}</div>
    </BottomSheet>
  )
}

function CheckRow({ label, isChecked, isDisabled, onChange }: { label: string; isChecked: boolean; isDisabled?: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" checked={isChecked} disabled={isDisabled} onChange={(event) => onChange(event.target.checked)} className="size-5 accent-primary" />
      <span className={isDisabled ? 'text-muted-foreground' : undefined}>{label}</span>
    </label>
  )
}

function ExerciseChoice({ summary, exercises, value, onChange }: { summary: ImportedExerciseSummary; exercises: Exercise[]; value: string; onChange: (value: string) => void }) {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]))
  const suggested = summary.match.candidateIds.map((id) => byId.get(id)).filter((exercise): exercise is Exercise => exercise !== undefined)
  const label = useId()
  return (
    <li className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span id={label} className="font-medium">
          {summary.name}
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">{t('settings.importReview.workoutCount', { count: summary.workoutCount })}</span>
      </div>
      <span className={summary.match.confidence === 'sure' ? 'text-xs text-primary' : 'text-xs text-muted-foreground'}>
        {t(MATCH_LABELS[summary.match.confidence])}
      </span>
      <select
        aria-labelledby={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 rounded-lg border border-border bg-background px-3"
      >
        {value === UNCHOSEN && (
          <option value={UNCHOSEN} disabled>
            {t('settings.importReview.chooseMatch')}
          </option>
        )}
        <option value={NEW_EXERCISE}>{t(summary.earlierImportId ? 'settings.importReview.keepOwn' : 'settings.importReview.newExercise', { name: summary.name })}</option>
        {suggested.length > 0 && (
          <optgroup label={t('settings.importReview.closest')}>
            {suggested.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label={t('settings.importReview.all')}>
          {exercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>
              {exercise.name}
            </option>
          ))}
        </optgroup>
      </select>
    </li>
  )
}

/** Not yet chosen: an exercise without a match waits for the person to pick one. */
const UNCHOSEN = ''

function initialChoices(plan: ImportPlan): Record<string, string> {
  return Object.fromEntries(
    plan.exercises.map((summary) => {
      if (summary.match.confidence === 'none' && !summary.earlierImportId) return [summary.name, UNCHOSEN]
      const choice = automaticChoice(summary)
      return [summary.name, choice === summary.earlierImportId ? NEW_EXERCISE : choice]
    }),
  )
}

interface ReviewProps {
  sourceLabel: string
  workoutTotal: number
  plan: ImportPlan
  onImport: (options: ImportOptions) => void
  onCancel: () => void
}

/** Lets the person choose what to import and which GetStrong exercise each imported exercise becomes. */
export function ImportReview({ sourceLabel, workoutTotal, plan, onImport, onCancel }: ReviewProps) {
  const exercises = useLiveQuery(
    async () =>
      (await db.exercises.toArray())
        .filter((exercise) => !exercise.archived && !plan.earlierImportIds.includes(exercise.id))
        .sort((first, second) => first.name.localeCompare(second.name)),
    [plan],
  )
  const [choices, setChoices] = useState(() => initialChoices(plan))
  const [isAddingWorkouts, setIsAddingWorkouts] = useState(plan.newWorkoutCount > 0)
  const [isKeepingNotes, setIsKeepingNotes] = useState(true)
  const [isRelinkingEarlierImports, setIsRelinkingEarlierImports] = useState(true)
  const unchosenCount = Object.values(choices).filter((choice) => choice === UNCHOSEN).length
  const hasEarlierImports = plan.exercises.some((summary) => summary.earlierImportId)
  const ordered = [...plan.exercises].sort((first, second) => NEEDS_CHECK_FIRST[first.match.confidence] - NEEDS_CHECK_FIRST[second.match.confidence])

  return (
    <DialogFrame
      title={t('settings.importReview.title', { app: sourceLabel })}
      footer={
        <>
          <button type="button" onClick={onCancel} className="min-h-11 flex-1 rounded-full border border-border font-medium">
            {t('settings.importReview.cancel')}
          </button>
          <button
            type="button"
            disabled={unchosenCount > 0}
            onClick={() => onImport({ choices, isAddingWorkouts, isKeepingNotes, isRelinkingEarlierImports })}
            className="min-h-11 flex-1 rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-50"
          >
            {t('settings.importReview.import')}
          </button>
        </>
      }
    >
      <p className="text-sm text-muted-foreground">
        {t('settings.importReview.fileSummary', { count: workoutTotal, new: plan.newWorkoutCount, existing: plan.existingWorkoutCount })}
      </p>
      <section aria-label={t('settings.importReview.whatToImport')} className="flex flex-col">
        <h3 className="font-semibold">{t('settings.importReview.whatToImport')}</h3>
        <CheckRow label={t('settings.importReview.newWorkouts', { count: plan.newWorkoutCount })} isChecked={isAddingWorkouts} isDisabled={plan.newWorkoutCount === 0} onChange={setIsAddingWorkouts} />
        <CheckRow label={t('settings.importReview.notes')} isChecked={isKeepingNotes} onChange={setIsKeepingNotes} />
        {hasEarlierImports && (
          <CheckRow label={t('settings.importReview.relink')} isChecked={isRelinkingEarlierImports} onChange={setIsRelinkingEarlierImports} />
        )}
      </section>
      <section aria-label={t('settings.importReview.exercises')} className="flex flex-col gap-2">
        <h3 className="font-semibold">{t('settings.importReview.exercises')}</h3>
        <p className="text-sm text-muted-foreground">{t('settings.importReview.exercisesHint')}</p>
        {unchosenCount > 0 && (
          <p role="status" className="text-sm font-medium text-primary">
            {t('settings.importReview.needsMatch', { count: unchosenCount })}
          </p>
        )}
        <ul className="flex flex-col gap-2">
          {ordered.map((summary) => (
            <ExerciseChoice
              key={summary.name}
              summary={summary}
              exercises={exercises ?? []}
              value={choices[summary.name]}
              onChange={(value) => setChoices((current) => ({ ...current, [summary.name]: value }))}
            />
          ))}
        </ul>
      </section>
    </DialogFrame>
  )
}

/** Says how an import went: the lines of what changed, or the error. */
export function ImportOutcome({ lines, error, onClose }: { lines?: string[]; error?: string; onClose: () => void }) {
  return (
    <DialogFrame
      title={error ? t('settings.importReview.failedTitle') : t('settings.importReview.doneTitle')}
      onDismiss={onClose}
      footer={
        <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-full bg-primary font-semibold text-primary-foreground">
          {t('settings.importReview.close')}
        </button>
      }
    >
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {lines?.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
    </DialogFrame>
  )
}
