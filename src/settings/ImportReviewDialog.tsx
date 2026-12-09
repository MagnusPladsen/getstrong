import { useLiveQuery } from 'dexie-react-hooks'
import { useId, useState, type ReactNode } from 'react'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import {
  automaticChoice,
  NEW_EXERCISE,
  type ImportedExerciseSummary,
  type ImportOptions,
  type ImportPlan,
} from '@/import/import-workouts'
import { plural } from './import-result-lines'

const MATCH_LABELS = { sure: 'Matched', likely: 'Check this match', none: 'No match found' } as const
const NEEDS_CHECK_FIRST = { none: 0, likely: 1, sure: 2 } as const


function DialogFrame({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-4 lg:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-dialog-title"
        className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-2xl border border-border bg-background pb-[env(safe-area-inset-bottom)]"
      >
        <h2 id="import-dialog-title" className="px-4 pt-4 text-xl font-bold">
          {title}
        </h2>
        <div className="flex flex-col gap-4 overflow-y-auto p-4">{children}</div>
        <div className="flex gap-2 border-t border-border p-4">{footer}</div>
      </div>
    </div>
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
        <span className="shrink-0 text-xs text-muted-foreground">{plural(summary.workoutCount, 'workout')}</span>
      </div>
      <span className={summary.match.confidence === 'sure' ? 'text-xs text-primary' : 'text-xs text-muted-foreground'}>
        {MATCH_LABELS[summary.match.confidence]}
      </span>
      <select
        aria-labelledby={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 rounded-lg border border-border bg-background px-3"
      >
        {value === UNCHOSEN && (
          <option value={UNCHOSEN} disabled>
            Choose a match or create new
          </option>
        )}
        <option value={NEW_EXERCISE}>{summary.earlierImportId ? `Keep as my exercise “${summary.name}”` : `New exercise “${summary.name}”`}</option>
        {suggested.length > 0 && (
          <optgroup label="Closest matches">
            {suggested.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label="All exercises">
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
      title={`Import from ${sourceLabel}`}
      footer={
        <>
          <button type="button" onClick={onCancel} className="min-h-11 flex-1 rounded-full border border-border font-medium">
            Cancel
          </button>
          <button
            type="button"
            disabled={unchosenCount > 0}
            onClick={() => onImport({ choices, isAddingWorkouts, isKeepingNotes, isRelinkingEarlierImports })}
            className="min-h-11 flex-1 rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-50"
          >
            Import
          </button>
        </>
      }
    >
      <p className="text-sm text-muted-foreground">
        {plural(workoutTotal, 'workout')} in this file: {plan.newWorkoutCount} new, {plan.existingWorkoutCount} already here.
      </p>
      <section aria-label="What to import" className="flex flex-col">
        <h3 className="font-semibold">What to import</h3>
        <CheckRow label={`New workouts (${plan.newWorkoutCount})`} isChecked={isAddingWorkouts} isDisabled={plan.newWorkoutCount === 0} onChange={setIsAddingWorkouts} />
        <CheckRow label="Workout and exercise notes" isChecked={isKeepingNotes} onChange={setIsKeepingNotes} />
        {hasEarlierImports && (
          <CheckRow label="Move earlier imported workouts onto the exercises picked below" isChecked={isRelinkingEarlierImports} onChange={setIsRelinkingEarlierImports} />
        )}
      </section>
      <section aria-label="Exercises" className="flex flex-col gap-2">
        <h3 className="font-semibold">Exercises</h3>
        <p className="text-sm text-muted-foreground">Linking to a GetStrong exercise counts these workouts toward its progress and records.</p>
        {unchosenCount > 0 && (
          <p role="status" className="text-sm font-medium text-primary">
            {unchosenCount} {unchosenCount === 1 ? 'exercise needs' : 'exercises need'} a match before importing.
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
      title={error ? 'Import failed' : 'Import complete'}
      footer={
        <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-full bg-primary font-semibold text-primary-foreground">
          Close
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
