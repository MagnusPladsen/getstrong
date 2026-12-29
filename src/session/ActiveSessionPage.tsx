import { useLiveQuery } from 'dexie-react-hooks'
import { useVerticalSwipe } from '@/lib/use-vertical-swipe'
import { requestSync } from '@/sync/use-sync'
import { confirmAction } from '@/lib/confirm-action'
import { ChevronDown, Dumbbell, Flag, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Exercise, SetEntry } from '@/db/types'
import { intlLocale, t } from '@/i18n/translate'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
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
  isWorkingSet,
  replaceExerciseInSession,
  type SessionDetail,
} from './session-repo'
import { workoutDisplayName } from '@/templates/template-display-name'
import SessionCommentField from './SessionCommentField'
import { ReorderExercisesSheet } from './ReorderExercisesSheet'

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

interface SetProgress {
  done: number
  total: number
}

/** Working sets ticked off so far, the same count the minimized workout bar shows. */
function countSetProgress(detail: SessionDetail): SetProgress {
  const sets = detail.exercises.flatMap((entry) => entry.sets).filter(isWorkingSet)
  return { done: sets.filter((set) => set.done).length, total: sets.length }
}

/** One quiet line under the workout name: the sets come first on this page, the totals only need a glance. */
function WorkoutStats({ volumeKg, unit, progress }: { volumeKg: number; unit: WeightUnit; progress: SetProgress }) {
  const volume = Math.round(kgToDisplay(volumeKg, unit)).toLocaleString(intlLocale())
  return (
    <dl aria-label={t('session.page.summary')} className="flex flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground">
      <div className="flex items-baseline gap-1.5">
        <dt>{t('session.page.sets')}</dt>
        <dd className="font-semibold tabular-nums text-foreground">{t('session.page.setsDone', { done: progress.done, count: progress.total })}</dd>
      </div>
      <span aria-hidden="true">·</span>
      <div className="flex items-baseline gap-1.5">
        <dt>{t('session.page.volume')}</dt>
        <dd className="font-semibold tabular-nums text-foreground">{`${volume} ${unit}`}</dd>
      </div>
    </dl>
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
  const [isReordering, setIsReordering] = useState(false)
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

  const progress = countSetProgress(detail)
  const progressPercent = progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100)

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pb-4 lg:max-w-2xl">
      <div className="sticky top-0 z-30 -mx-4 -mt-[env(safe-area-inset-top)] bg-background/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-sm lg:-mt-6 lg:pt-6">
        <div {...minimizeSwipe} className="relative flex items-center justify-between gap-3 py-2">
          <button
            type="button"
            onClick={handleMinimize}
            aria-label={t('session.page.minimize')}
            title={t('session.page.minimize')}
            className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
          >
            <ChevronDown aria-hidden="true" className="size-6" />
          </button>
          <ElapsedTimer startedAt={session.startedAt} className="absolute left-1/2 -translate-x-1/2 font-display text-2xl font-bold tabular-nums" />
          <button
            type="button"
            onClick={() => void handleFinish()}
            className="flex min-h-11 items-center rounded-full bg-primary px-5 font-bold text-primary-foreground"
          >
            {t('session.page.finish')}
          </button>
        </div>
        <div
          role="progressbar"
          aria-label={t('session.page.progress')}
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.done}
          className="h-1 overflow-hidden rounded-full bg-secondary"
        >
          <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>
      <header className="flex flex-col gap-0.5">
        <h1 className="text-2xl font-bold">{workoutDisplayName(session)}</h1>
        <WorkoutStats volumeKg={calculateVolumeKg(detail.exercises)} unit={unit} progress={progress} />
      </header>
      {workout.hasWaterReminders && <WaterReminder sessionId={session.id} startedAt={session.startedAt} />}
      {detail.exercises.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-8 text-center">
          <Dumbbell aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="font-semibold">{t('session.page.emptyTitle')}</p>
          <p className="text-sm text-muted-foreground">{t('session.page.emptyText')}</p>
        </div>
      )}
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
          onReorder={detail.exercises.length > 1 ? () => setIsReordering(true) : undefined}
        />
      ))}
      <button
        type="button"
        onClick={() => setIsPickerOpen(true)}
        className={cn(
          'flex min-h-14 items-center justify-center gap-2 rounded-2xl font-semibold',
          detail.exercises.length === 0 ? 'bg-primary text-primary-foreground' : 'border border-dashed border-primary text-primary',
        )}
      >
        <Plus aria-hidden="true" className="size-5" />
        {t('session.page.addExercise')}
      </button>
      <SessionCommentField session={session} />
      {detail.exercises.length > 0 && (
        <button
          type="button"
          onClick={() => void handleFinish()}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-primary font-bold text-primary-foreground"
        >
          <Flag aria-hidden="true" className="size-5" />
          {t('session.page.finishWorkout')}
        </button>
      )}
      <button type="button" onClick={() => void handleDiscard()} className="min-h-11 self-center px-3 text-sm text-muted-foreground underline underline-offset-4">
        {t('session.page.discard')}
      </button>
      {isPickerOpen && <ExercisePicker onPick={handlePick} onClose={() => setIsPickerOpen(false)} />}
      {isReordering && <ReorderExercisesSheet sessionId={session.id} entries={detail.exercises} onClose={() => setIsReordering(false)} />}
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
