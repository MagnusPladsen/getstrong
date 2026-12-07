import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Exercise, Session, SetEntry } from '@/db/types'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { useDraft } from '@/lib/use-draft'
import RestTimerBanner, { RestFlash } from '@/rest-timer/RestTimerBanner'
import { useRestTimer } from '@/rest-timer/use-rest-timer'
import { getSetting } from '@/settings/settings-repo'
import { listTemplates } from '@/templates/template-repo'
import ElapsedTimer from './ElapsedTimer'
import ExerciseCard from './ExerciseCard'
import ExercisePicker from './ExercisePicker'
import { getStickyNote, setSessionComment } from './notes-repo'
import { getPreviousSets } from './prefill'
import {
  addExerciseToSession,
  discardSession,
  finishSession,
  getActiveSession,
  getSessionDetail,
  startSession,
  type SessionDetail,
} from './session-repo'

interface ActiveWorkout {
  detail: SessionDetail
  previousSetsByExercise: Map<string, SetEntry[]>
  stickyNotesByExercise: Map<string, string>
  unit: WeightUnit
}

async function loadActiveWorkout(): Promise<ActiveWorkout | null> {
  const session = await getActiveSession(db)
  if (!session) return null
  const detail = await getSessionDetail(db, session.id)
  const exerciseIds = [...new Set(detail.exercises.map((entry) => entry.exercise.id))]
  const previousSets = await Promise.all(exerciseIds.map((id) => getPreviousSets(db, id, session.id)))
  const stickyNotes = await Promise.all(exerciseIds.map((id) => getStickyNote(db, id)))
  return {
    detail,
    previousSetsByExercise: new Map(exerciseIds.map((id, index) => [id, previousSets[index]])),
    stickyNotesByExercise: new Map(exerciseIds.map((id, index) => [id, stickyNotes[index]])),
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
  }
}

function calculateVolumeKg(detail: SessionDetail): number {
  return detail.exercises
    .filter((entry) => entry.exercise.setType === 'weight_reps')
    .flatMap((entry) => entry.sets)
    .filter((set) => set.done)
    .reduce((total, set) => total + (set.weightKg ?? 0) * (set.reps ?? 0), 0)
}

function formatSessionDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

function StartWorkoutPanel() {
  const templates = useLiveQuery(() => listTemplates(db), [])

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold">Workout</h1>
      <button
        type="button"
        onClick={() => void startSession(db, {})}
        className="flex min-h-12 items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground"
      >
        Start empty workout
      </button>
      <section aria-labelledby="start-from-template" className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 id="start-from-template" className="text-lg font-semibold">Start from template</h2>
          <Link to="/templates" className="flex min-h-11 items-center text-sm underline">
            Edit templates
          </Link>
        </div>
        {templates?.length === 0 && <p className="text-muted-foreground">No templates yet</p>}
        <ul className="flex flex-col gap-2">
          {templates?.map((template) => (
            <li key={template.id}>
              <button
                type="button"
                onClick={() => void startSession(db, { templateId: template.id })}
                className="flex min-h-14 w-full flex-col justify-center rounded-xl border border-border bg-card px-4 py-2 text-left"
              >
                <span className="font-medium">{template.name}</span>
                <span className="text-sm text-muted-foreground">
                  {template.exercises.length} {template.exercises.length === 1 ? 'exercise' : 'exercises'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

function SessionCommentField({ session }: { session: Session }) {
  const [draft, setDraft] = useDraft(session.comment)

  function handleBlur() {
    if (draft !== session.comment) void setSessionComment(db, session.id, draft)
  }

  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium">Workout comment</span>
      <textarea
        value={draft}
        rows={3}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={handleBlur}
        className="min-h-11 rounded-lg border border-border bg-card p-3"
      />
    </label>
  )
}

function WorkoutSummary({ startedAt, volumeKg, unit }: { startedAt: number; volumeKg: number; unit: WeightUnit }) {
  const volume = Math.round(kgToDisplay(volumeKg, unit)).toLocaleString('en-US')
  return (
    <section aria-label="Workout summary" className="flex items-end justify-between rounded-xl border border-border bg-card p-4">
      <ElapsedTimer startedAt={startedAt} />
      <div className="flex flex-col items-end">
        <span className="text-xs uppercase text-muted-foreground">Volume</span>
        <span className="font-display text-xl font-bold tabular-nums">{`${volume} ${unit}`}</span>
      </div>
    </section>
  )
}

function blurActiveTextField() {
  const active = document.activeElement
  if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) active.blur()
}

function useSaveTypedValueBeforeSuspend() {
  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') blurActiveTextField()
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pagehide', blurActiveTextField)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pagehide', blurActiveTextField)
    }
  }, [])
}

interface ActiveWorkoutViewProps {
  workout: ActiveWorkout
  onSetCompleted?: (set: SetEntry) => void
}

function ActiveWorkoutView({ workout, onSetCompleted }: ActiveWorkoutViewProps) {
  const navigate = useNavigate()
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const restTimer = useRestTimer()
  const { detail, unit } = workout
  const { session } = detail
  useSaveTypedValueBeforeSuspend()

  function handleSetCompleted(set: SetEntry) {
    restTimer.start()
    onSetCompleted?.(set)
  }

  async function handleFinish() {
    if (!window.confirm('Finish workout?')) return
    await finishSession(db, session.id)
    navigate(`/history/${session.id}`)
  }

  function handleDiscard() {
    if (window.confirm('Discard this workout? This cannot be undone.')) void discardSession(db, session.id)
  }

  function handlePick(exercise: Exercise) {
    setIsPickerOpen(false)
    void addExerciseToSession(db, session.id, exercise.id)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold">{session.name}</h1>
          <p className="text-sm text-muted-foreground">{formatSessionDate(session.startedAt)}</p>
        </div>
        <button
          type="button"
          onClick={() => void handleFinish()}
          className="flex min-h-11 items-center rounded-full bg-primary px-5 font-bold text-primary-foreground"
        >
          Finish
        </button>
      </header>
      <WorkoutSummary startedAt={session.startedAt} volumeKg={calculateVolumeKg(detail)} unit={unit} />
      {detail.exercises.map((entry) => (
        <ExerciseCard
          key={entry.sessionExercise.id}
          sessionExercise={entry.sessionExercise}
          exercise={entry.exercise}
          sets={entry.sets}
          previousSets={workout.previousSetsByExercise.get(entry.exercise.id) ?? []}
          stickyNote={workout.stickyNotesByExercise.get(entry.exercise.id) ?? ''}
          unit={unit}
          onSetCompleted={handleSetCompleted}
        />
      ))}
      <button
        type="button"
        onClick={() => setIsPickerOpen(true)}
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-primary font-medium text-primary"
      >
        <Plus aria-hidden="true" className="size-4" />
        Add exercise
      </button>
      <SessionCommentField session={session} />
      <button type="button" onClick={handleDiscard} className="min-h-11 self-center text-sm text-muted-foreground underline">
        Discard workout
      </button>
      {isPickerOpen && <ExercisePicker onPick={handlePick} onClose={() => setIsPickerOpen(false)} />}
      {restTimer.state && (
        <RestTimerBanner state={restTimer.state} now={restTimer.now} onAdjust={restTimer.adjust} onSkip={restTimer.skip} />
      )}
      <RestFlash />
    </main>
  )
}

interface ActiveSessionPageProps {
  onSetCompleted?: (set: SetEntry) => void
}

export default function ActiveSessionPage({ onSetCompleted }: ActiveSessionPageProps) {
  const workout = useLiveQuery(loadActiveWorkout, [])
  if (workout === undefined) return null
  if (workout === null) return <StartWorkoutPanel />
  return <ActiveWorkoutView workout={workout} onSetCompleted={onSetCompleted} />
}
