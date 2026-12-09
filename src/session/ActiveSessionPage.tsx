import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Exercise, SetEntry } from '@/db/types'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { getDefaultRest, getExerciseRests, REST_OFF } from '@/rest-timer/rest-options'
import { useRestTimerControls } from '@/rest-timer/rest-timer-context'
import { getSetting } from '@/settings/settings-repo'
import { listTemplates } from '@/templates/template-repo'
import { QuoteCard } from '@/motivation/QuoteCard'
import ElapsedTimer from './ElapsedTimer'
import ExerciseCard from './ExerciseCard'
import { buildSupersetLabels, canLinkWithNext, isLastInSuperset } from './superset'
import ExercisePicker from './ExercisePicker'
import { getStickyNote } from './notes-repo'
import { getPreviousSets } from './prefill'
import { suggestProgression, type Suggestion } from './progression'
import { loadExerciseHistory } from '@/progress/progress-data'
import {
  addExerciseToSession,
  calculateVolumeKg,
  countSetsToDrop,
  discardSession,
  finishSession,
  getActiveSession,
  getSessionDetail,
  replaceExerciseInSession,
  type SessionDetail,
} from './session-repo'
import SessionCommentField from './SessionCommentField'
import { useStartWorkout } from './use-start-workout'

interface ActiveWorkout {
  detail: SessionDetail
  previousSetsByExercise: Map<string, SetEntry[]>
  stickyNotesByExercise: Map<string, string>
  suggestionsByExercise: Map<string, Suggestion | undefined>
  unit: WeightUnit
  showRpe: boolean
  exerciseRests: Map<string, number>
  defaultRestSec: number
}

async function loadActiveWorkout(): Promise<ActiveWorkout | null> {
  const session = await getActiveSession(db)
  if (!session) return null
  const detail = await getSessionDetail(db, session.id)
  const exerciseIds = [...new Set(detail.exercises.map((entry) => entry.exercise.id))]
  const previousSets = await Promise.all(exerciseIds.map((id) => getPreviousSets(db, id, session.id)))
  const stickyNotes = await Promise.all(exerciseIds.map((id) => getStickyNote(db, id)))
  const histories = await Promise.all(exerciseIds.map((id) => loadExerciseHistory(db, id)))
  const exerciseById = new Map(detail.exercises.map((entry) => [entry.exercise.id, entry.exercise]))
  return {
    detail,
    previousSetsByExercise: new Map(exerciseIds.map((id, index) => [id, previousSets[index]])),
    stickyNotesByExercise: new Map(exerciseIds.map((id, index) => [id, stickyNotes[index]])),
    suggestionsByExercise: new Map(
      exerciseIds.map((id, index) => {
        const exercise = exerciseById.get(id)
        return [id, exercise ? suggestProgression(exercise, histories[index]) : undefined]
      }),
    ),
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    showRpe: await getSetting<boolean>(db, 'showRpe', false),
    exerciseRests: await getExerciseRests(db),
    defaultRestSec: await getDefaultRest(db),
  }
}

function formatSessionDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

function StartWorkoutPanel() {
  const templates = useLiveQuery(() => listTemplates(db), [])
  const { requestStart, openTemplate, dialog } = useStartWorkout()

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 lg:max-w-2xl">
      <h1 className="text-2xl font-bold">Workout</h1>
      <button
        type="button"
        onClick={() => requestStart()}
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
                onClick={() => openTemplate(template.id)}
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
      {dialog}
    </main>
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

function buildFinishPrompt(droppedCount: number): string {
  if (droppedCount === 0) return 'Finish workout?'
  const noun = droppedCount === 1 ? 'set' : 'sets'
  return `Finish workout? ${droppedCount} unticked ${noun} will be removed.`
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
  const [replacing, setReplacing] = useState<{ sessionExerciseId: string; exercise: Exercise }>()
  const restTimer = useRestTimerControls()
  const { detail, unit } = workout
  const { session } = detail
  useSaveTypedValueBeforeSuspend()

  const sessionExercises = detail.exercises.map((entry) => entry.sessionExercise)
  const supersetLabels = buildSupersetLabels(sessionExercises)

  function handleSetCompleted(set: SetEntry) {
    const restSec = workout.exerciseRests.get(set.exerciseId)
    if (restSec !== REST_OFF && isLastInSuperset(sessionExercises, set.sessionExerciseId)) restTimer.start(restSec)
    onSetCompleted?.(set)
  }

  async function handleFinish() {
    const droppedCount = countSetsToDrop(detail.exercises.flatMap((entry) => entry.sets))
    if (!window.confirm(buildFinishPrompt(droppedCount))) return
    await finishSession(db, session.id)
    restTimer.skip()
    navigate(`/history/${session.id}`, { state: { isJustFinished: true } })
  }

  function handleDiscard() {
    if (window.confirm('Discard this workout? This cannot be undone.')) {
      restTimer.skip()
      void discardSession(db, session.id)
    }
  }

  function handlePick(exercise: Exercise) {
    setIsPickerOpen(false)
    void addExerciseToSession(db, session.id, exercise.id)
  }

  function handleReplace(sessionExerciseId: string, exercise: Exercise, sets: SetEntry[]) {
    const hasLoggedSets = sets.some((set) => set.done)
    if (hasLoggedSets && !window.confirm(`Replace ${exercise.name}? Its logged sets will be removed.`)) return
    setReplacing({ sessionExerciseId, exercise })
  }

  function handleReplacePick(exercise: Exercise) {
    if (replacing) void replaceExerciseInSession(db, replacing.sessionExerciseId, exercise.id)
    setReplacing(undefined)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 lg:max-w-2xl">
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
      <WorkoutSummary startedAt={session.startedAt} volumeKg={calculateVolumeKg(detail.exercises)} unit={unit} />
      <QuoteCard seed={session.id} />
      {detail.exercises.map((entry) => (
        <ExerciseCard
          key={entry.sessionExercise.id}
          sessionExercise={entry.sessionExercise}
          exercise={entry.exercise}
          sets={entry.sets}
          previousSets={workout.previousSetsByExercise.get(entry.exercise.id) ?? []}
          stickyNote={workout.stickyNotesByExercise.get(entry.exercise.id) ?? ''}
          suggestion={workout.suggestionsByExercise.get(entry.exercise.id)}
          unit={unit}
          showRpe={workout.showRpe}
          supersetLabel={supersetLabels.get(entry.sessionExercise.id)}
          canLinkNext={canLinkWithNext(sessionExercises, entry.sessionExercise.id)}
          onSetCompleted={handleSetCompleted}
          rest={{ customSec: workout.exerciseRests.get(entry.exercise.id), defaultSec: workout.defaultRestSec }}
          onReplace={() => handleReplace(entry.sessionExercise.id, entry.exercise, entry.sets)}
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
      {replacing && (
        <ExercisePicker
          title={`Replace ${replacing.exercise.name}`}
          initialGroup={replacing.exercise.group}
          onPick={handleReplacePick}
          onClose={() => setReplacing(undefined)}
        />
      )}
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
