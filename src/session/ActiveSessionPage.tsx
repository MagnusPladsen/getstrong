import { useLiveQuery } from 'dexie-react-hooks'
import { useVerticalSwipe } from '@/lib/use-vertical-swipe'
import { requestSync } from '@/sync/use-sync'
import { confirmAction } from '@/lib/confirm-action'
import { ChevronDown, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Exercise, SetEntry } from '@/db/types'
import { intlLocale, t } from '@/i18n/translate'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { getDefaultRest, getExerciseRests, REST_OFF } from '@/rest-timer/rest-options'
import { useRestTimerControls } from '@/rest-timer/rest-timer-context'
import { getSetting } from '@/settings/settings-repo'
import WorkoutStartPanel from '@/workout/WorkoutStartPanel'
import ElapsedTimer from './ElapsedTimer'
import { WaterReminder } from './WaterReminder'
import { WATER_REMINDER_SETTING } from './water-reminder'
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
import { workoutDisplayName } from '@/templates/template-display-name'
import SessionCommentField from './SessionCommentField'

interface ActiveWorkout {
  detail: SessionDetail
  previousSetsByExercise: Map<string, SetEntry[]>
  stickyNotesByExercise: Map<string, string>
  suggestionsByExercise: Map<string, Suggestion | undefined>
  unit: WeightUnit
  showRpe: boolean
  hasWaterReminders: boolean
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
    hasWaterReminders: await getSetting<boolean>(db, WATER_REMINDER_SETTING, true),
    exerciseRests: await getExerciseRests(db),
    defaultRestSec: await getDefaultRest(db),
  }
}

function formatSessionDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long' })
}

function WorkoutSummary({ startedAt, volumeKg, unit }: { startedAt: number; volumeKg: number; unit: WeightUnit }) {
  const volume = Math.round(kgToDisplay(volumeKg, unit)).toLocaleString(intlLocale())
  return (
    <section aria-label={t('session.page.summary')} className="flex items-end justify-between rounded-xl border border-border bg-card p-4">
      <ElapsedTimer startedAt={startedAt} />
      <div className="flex flex-col items-end">
        <span className="text-xs uppercase text-muted-foreground">{t('session.page.volume')}</span>
        <span className="font-display text-xl font-bold tabular-nums">{`${volume} ${unit}`}</span>
      </div>
    </section>
  )
}

function buildFinishPrompt(droppedCount: number): string {
  if (droppedCount === 0) return t('session.finishDialog.title')
  return t('session.finishDialog.titleWithDropped', { count: droppedCount })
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
  const location = useLocation()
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

  const minimizeSwipe = useVerticalSwipe('down', handleMinimize)

  function handleMinimize() {
    const isFirstPage = location.key === 'default' || (location.state as { isResumedOnLaunch?: boolean } | null)?.isResumedOnLaunch === true
    if (isFirstPage) navigate('/', { replace: true })
    else navigate(-1)
  }

  async function handleFinish() {
    const droppedCount = countSetsToDrop(detail.exercises.flatMap((entry) => entry.sets))
    const isConfirmed = await confirmAction({ title: buildFinishPrompt(droppedCount), confirmLabel: t('session.finishDialog.confirm'), isDestructive: false })
    if (!isConfirmed) return
    await finishSession(db, session.id)
    restTimer.skip()
    requestSync()
    navigate(`/done/${session.id}`, { replace: true })
  }

  async function handleDiscard() {
    const isConfirmed = await confirmAction({
      title: t('session.discardDialog.title'),
      message: t('session.discardDialog.message'),
      confirmLabel: t('session.discardDialog.confirm'),
    })
    if (!isConfirmed) return
    restTimer.skip()
    await discardSession(db, session.id)
  }

  function handlePick(exercise: Exercise) {
    setIsPickerOpen(false)
    void addExerciseToSession(db, session.id, exercise.id)
  }

  async function handleReplace(sessionExerciseId: string, exercise: Exercise, sets: SetEntry[]) {
    const hasLoggedSets = sets.some((set) => set.done)
    const confirmOptions = {
      title: t('session.replaceDialog.title', { name: exercise.name }),
      message: t('session.replaceDialog.message'),
      confirmLabel: t('session.replaceDialog.confirm'),
    }
    if (hasLoggedSets && !(await confirmAction(confirmOptions))) return
    setReplacing({ sessionExerciseId, exercise })
  }

  function handleReplacePick(exercise: Exercise) {
    if (replacing) void replaceExerciseInSession(db, replacing.sessionExerciseId, exercise.id)
    setReplacing(undefined)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 lg:max-w-2xl">
      <div {...minimizeSwipe} className="relative flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleMinimize}
          aria-label={t('session.page.minimize')}
          title={t('session.page.minimize')}
          className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
        >
          <ChevronDown aria-hidden="true" className="size-6" />
        </button>
        <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-1 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-border lg:hidden" />
        <button
          type="button"
          onClick={() => void handleFinish()}
          className="flex min-h-11 items-center rounded-full bg-primary px-5 font-bold text-primary-foreground"
        >
          {t('session.page.finish')}
        </button>
      </div>
      <header className="-mt-2 flex flex-col">
        <h1 className="text-2xl font-bold">{workoutDisplayName(session)}</h1>
        <p className="text-sm text-muted-foreground">{formatSessionDate(session.startedAt)}</p>
      </header>
      {workout.hasWaterReminders && <WaterReminder sessionId={session.id} startedAt={session.startedAt} />}
      <WorkoutSummary startedAt={session.startedAt} volumeKg={calculateVolumeKg(detail.exercises)} unit={unit} />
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
          onReplace={() => void handleReplace(entry.sessionExercise.id, entry.exercise, entry.sets)}
        />
      ))}
      <button
        type="button"
        onClick={() => setIsPickerOpen(true)}
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-primary font-medium text-primary"
      >
        <Plus aria-hidden="true" className="size-4" />
        {t('session.page.addExercise')}
      </button>
      <SessionCommentField session={session} />
      <button type="button" onClick={() => void handleDiscard()} className="min-h-11 self-center text-sm text-muted-foreground underline">
        {t('session.page.discard')}
      </button>
      {isPickerOpen && <ExercisePicker onPick={handlePick} onClose={() => setIsPickerOpen(false)} />}
      {replacing && (
        <ExercisePicker
          title={t('session.picker.replaceTitle', { name: replacing.exercise.name })}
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
  if (workout === null) return <WorkoutStartPanel />
  return <ActiveWorkoutView workout={workout} onSetCompleted={onSetCompleted} />
}
