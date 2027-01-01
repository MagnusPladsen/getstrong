import { useLiveQuery } from 'dexie-react-hooks'
import { useVerticalSwipe } from '@/lib/use-vertical-swipe'
import { requestSync } from '@/sync/use-sync'
import { confirmAction } from '@/lib/confirm-action'
import { ChevronDown, Dumbbell, Flag, Plus } from 'lucide-react'
import { Fragment, useEffect, useState, type HTMLAttributes } from 'react'
import { useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Exercise, SetEntry, SetType } from '@/db/types'
import { formatVolume } from '@/history/format-session'
import { t } from '@/i18n/translate'
import type { WeightUnit } from '@/lib/units'
import { UpdateBanner } from '@/pwa/UpdateBanner'
import { cn } from '@/lib/utils'
import { getDefaultRest, getExerciseRests, REST_OFF } from '@/rest-timer/rest-options'
import { useRestTimerControls } from '@/rest-timer/rest-timer-context'
import { getSetting } from '@/settings/settings-repo'
import WorkoutStartPanel from '@/workout/WorkoutStartPanel'
import ElapsedTimer from './ElapsedTimer'
import { WaterReminder } from './WaterReminder'
import { WATER_REMINDER_SETTING } from './water-reminder'
import ExerciseCard from './ExerciseCard'
import { HowToHint } from './HowToHint'
import { buildSupersetLabels, canLinkWithNext, isLastInSuperset } from './superset'
import ExercisePicker from './ExercisePicker'
import { getStickyNote } from './notes-repo'
import { forgetExercisePasts, loadExercisePast } from './exercise-past'
import { suggestProgression, type Suggestion } from './progression'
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
import { findNextSet } from './next-set'
import { useNextSetScroll } from './use-next-set-scroll'
import { useWorkoutStatus, type WorkoutStatus } from './use-workout-status'
import { DRAG_ZONE_ATTRIBUTE } from './drawer/drawer-gesture'
import { handoffPart } from './drawer/handoff-parts'
import { useWorkoutPresentation } from './drawer/presentation'
import { useMinimizeWorkout } from './use-minimize-workout'

const TIMED_SET_TYPES = new Set<SetType>(['time', 'distance_time'])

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
  const pasts = await Promise.all(exerciseIds.map((id) => loadExercisePast(db, session.id, id)))
  const stickyNotes = await Promise.all(exerciseIds.map((id) => getStickyNote(db, id)))
  const exerciseById = new Map(detail.exercises.map((entry) => [entry.exercise.id, entry.exercise]))
  return {
    detail,
    previousSetsByExercise: new Map(exerciseIds.map((id, index) => [id, pasts[index].previousSets])),
    stickyNotesByExercise: new Map(exerciseIds.map((id, index) => [id, stickyNotes[index]])),
    suggestionsByExercise: new Map(
      exerciseIds.map((id, index) => {
        const exercise = exerciseById.get(id)
        return [id, exercise ? suggestProgression(exercise, pasts[index].history) : undefined]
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

interface WorkoutToolbarProps {
  startedAt: number
  progress: SetProgress
  /** What has been lifted so far ("4,250 kg"), shown after the set count where the screen is wide enough. */
  volumeText?: string
  onMinimize: () => void
  /** Without it the Finish button is shown but switched off, while the workout is still loading. */
  onFinish?: () => void
  /** Touch handlers for the swipe that minimises the workout, where the workout is a page. */
  swipeHandlers?: HTMLAttributes<HTMLDivElement>
  /** In the phone's drawer the toolbar is the part you drag: it shows a grab handle and the drawer follows the finger. */
  isDrawerHandle?: boolean
}

/** Stays at the top while you scroll: minimise, the clock with the sets done under it, Finish and the progress line. */
function WorkoutToolbar({ startedAt, progress, volumeText, onMinimize, onFinish, swipeHandlers, isDrawerHandle = false }: WorkoutToolbarProps) {
  const progressPercent = progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100)
  return (
    <div
      {...(isDrawerHandle ? { [DRAG_ZONE_ATTRIBUTE]: '' } : {})}
      className={cn(
        'sticky top-0 z-30 -mx-4 bg-background/95 px-4 backdrop-blur-sm',
        // In the drawer the toolbar is the sheet's top edge: a little room for the grabber, nothing for the status bar.
        isDrawerHandle ? 'touch-none pt-3' : '-mt-[var(--gs-safe-top)] pt-[calc(var(--gs-safe-top)+0.5rem)] lg:-mt-6 lg:pt-6',
      )}
    >
      {isDrawerHandle && (
        <span
          aria-hidden="true"
          data-testid="workout-drawer-handle"
          {...handoffPart('grabber')}
          className="absolute top-1.5 left-1/2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-muted-foreground/50"
        />
      )}
      {/* Equal side columns keep the clock centred; when a long line under it needs the room, they give way instead of overlapping. */}
      <div {...swipeHandlers} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-2">
        <button
          type="button"
          onClick={onMinimize}
          aria-label={t('session.page.minimize')}
          title={t('session.page.minimize')}
          {...(isDrawerHandle ? handoffPart('arrow') : {})}
          className="-ml-2 flex size-11 shrink-0 items-center justify-center justify-self-start rounded-full text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
        >
          <ChevronDown aria-hidden="true" className="size-6" />
        </button>
        <div className="pointer-events-none flex flex-col items-center gap-0.5">
          <ElapsedTimer startedAt={startedAt} {...handoffPart('clock')} className="font-display text-2xl leading-none font-bold tabular-nums" />
          {progress.total > 0 && (
            <span {...handoffPart('sets')} className="text-xs leading-none whitespace-nowrap tabular-nums text-muted-foreground">
              {t('session.bar.setProgress', { done: progress.done, count: progress.total })}
              {volumeText && (
                <span className="max-[359px]:hidden">
                  <span aria-hidden="true"> · {volumeText}</span>
                  <span className="sr-only">, {t('session.page.volumeSoFar', { volume: volumeText })}</span>
                </span>
              )}
            </span>
          )}
        </div>
        <button
          type="button"
          disabled={!onFinish}
          onClick={onFinish}
          {...handoffPart('finish')}
          className="flex min-h-11 items-center justify-self-end rounded-full bg-primary px-5 font-bold text-primary-foreground disabled:opacity-60"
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

interface WorkoutBodyProps {
  workout: ActiveWorkout
  onFinish: () => void
  onSetCompleted?: (set: SetEntry) => void
}

/** Everything under the toolbar and the name: the exercise cards, Add exercise, the comment, Finish and Discard. */
function WorkoutBody({ workout, onFinish, onSetCompleted }: WorkoutBodyProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [isReordering, setIsReordering] = useState(false)
  const [replacing, setReplacing] = useState<{ sessionExerciseId: string; exercise: Exercise }>()
  const restTimer = useRestTimerControls()
  const { detail, unit } = workout
  const { session } = detail
  useSaveTypedValueBeforeSuspend()
  const nextSetId = findNextSet(detail.exercises)?.id
  const doneCount = detail.exercises.flatMap((entry) => entry.sets).filter((set) => set.done).length
  useNextSetScroll(nextSetId, doneCount)

  const sessionExercises = detail.exercises.map((entry) => entry.sessionExercise)
  const supersetLabels = buildSupersetLabels(sessionExercises)
  const currentExerciseIds = sessionExercises.map((row) => row.exerciseId)

  /** A warm-up jog or other timed warm-up needs no rest countdown after it; warm-up sets of a lift still get one. */
  function isCardioWarmup(set: SetEntry): boolean {
    const setType = detail.exercises.find((entry) => entry.sessionExercise.id === set.sessionExerciseId)?.exercise.setType
    return set.kind === 'warmup' && setType !== undefined && TIMED_SET_TYPES.has(setType)
  }

  function handleSetCompleted(set: SetEntry) {
    const restSec = workout.exerciseRests.get(set.exerciseId)
    if (restSec !== REST_OFF && !isCardioWarmup(set) && isLastInSuperset(sessionExercises, set.sessionExerciseId)) restTimer.start(restSec)
    onSetCompleted?.(set)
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
    <>
      {workout.hasWaterReminders && <WaterReminder sessionId={session.id} startedAt={session.startedAt} />}
      {detail.exercises.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-8 text-center">
          <Dumbbell aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="font-semibold">{t('session.page.emptyTitle')}</p>
          <p className="text-sm text-muted-foreground">{t('session.page.emptyText')}</p>
        </div>
      )}
      {detail.exercises.map((entry, index) => (
        <Fragment key={entry.sessionExercise.id}>
        <ExerciseCard
          sessionExercise={entry.sessionExercise}
          exercise={entry.exercise}
          sets={entry.sets}
          previousSets={workout.previousSetsByExercise.get(entry.exercise.id) ?? []}
          stickyNote={workout.stickyNotesByExercise.get(entry.exercise.id) ?? ''}
          suggestion={workout.suggestionsByExercise.get(entry.exercise.id)}
          unit={unit}
          showRpe={workout.showRpe}
          nextSetId={nextSetId}
          supersetLabel={supersetLabels.get(entry.sessionExercise.id)}
          canLinkNext={canLinkWithNext(sessionExercises, entry.sessionExercise.id)}
          onSetCompleted={handleSetCompleted}
          rest={{ customSec: workout.exerciseRests.get(entry.exercise.id), defaultSec: workout.defaultRestSec }}
          onReplace={() => void handleReplace(entry.sessionExercise.id, entry.exercise, entry.sets)}
          onReorder={detail.exercises.length > 1 ? () => setIsReordering(true) : undefined}
        />
        {index === 0 && <HowToHint />}
        </Fragment>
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
          onClick={onFinish}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-primary font-bold text-primary-foreground"
        >
          <Flag aria-hidden="true" className="size-5" />
          {t('session.page.finishWorkout')}
        </button>
      )}
      <button type="button" onClick={() => void handleDiscard()} className="min-h-11 self-center px-3 text-sm text-muted-foreground underline underline-offset-4">
        {t('session.page.discard')}
      </button>
      {isPickerOpen && (
        <ExercisePicker
          suggest={{ kind: 'workout', exerciseIds: currentExerciseIds, name: session.name, templateId: session.templateId }}
          onPick={handlePick}
          onClose={() => setIsPickerOpen(false)}
        />
      )}
      {isReordering && <ReorderExercisesSheet sessionId={session.id} entries={detail.exercises} onClose={() => setIsReordering(false)} />}
      {replacing && (
        <ExercisePicker
          title={t('session.picker.replaceTitle', { name: replacing.exercise.name })}
          initialGroup={replacing.exercise.group}
          excludeExerciseId={replacing.exercise.id}
          pickAction="replace"
          suggest={{ kind: 'replace', replaceExerciseId: replacing.exercise.id, exerciseIds: currentExerciseIds, name: session.name, templateId: session.templateId }}
          onPick={handleReplacePick}
          onClose={() => setReplacing(undefined)}
        />
      )}
    </>
  )
}

const LOADING_CARD_COUNT = 2

interface ActiveWorkoutScreenProps {
  /** The open workout's name, clock and set count: known at once, before the sets have loaded. */
  status?: WorkoutStatus | null
  workout?: ActiveWorkout
  onSetCompleted?: (set: SetEntry) => void
}

/**
 * The running workout. The toolbar and name show as soon as the workout is known, with grey cards until
 * its sets have loaded, so the screen is never blank and the toolbar never swaps under your thumb.
 */
function ActiveWorkoutScreen({ status, workout, onSetCompleted }: ActiveWorkoutScreenProps) {
  const navigate = useNavigate()
  const restTimer = useRestTimerControls()
  const handleMinimize = useMinimizeWorkout()
  const minimizeSwipe = useVerticalSwipe('down', handleMinimize)
  const isInDrawer = useWorkoutPresentation() === 'drawer'
  const session = workout?.detail.session
  const startedAt = session?.startedAt ?? status?.startedAt
  if (startedAt === undefined) return null
  const progress = workout ? countSetProgress(workout.detail) : { done: status?.doneSets ?? 0, total: status?.totalSets ?? 0 }
  const volumeKg = workout ? calculateVolumeKg(workout.detail.exercises) : 0

  async function handleFinish() {
    if (!workout || !session) return
    const droppedCount = countSetsToDrop(workout.detail.exercises.flatMap((entry) => entry.sets))
    const isConfirmed = await confirmAction({ title: buildFinishPrompt(droppedCount), confirmLabel: t('session.finishDialog.confirm'), isDestructive: false })
    if (!isConfirmed) return
    await finishSession(db, session.id)
    restTimer.skip()
    requestSync()
    void navigate(`/done/${session.id}`, { replace: true })
  }

  return (
    <main aria-busy={!workout} className="mx-auto flex max-w-xl flex-col gap-4 px-4 pb-4 lg:max-w-2xl">
      <WorkoutToolbar
        startedAt={startedAt}
        progress={progress}
        volumeText={volumeKg > 0 && workout ? formatVolume(volumeKg, workout.unit) : undefined}
        onMinimize={handleMinimize}
        onFinish={workout ? () => void handleFinish() : undefined}
        swipeHandlers={isInDrawer ? undefined : minimizeSwipe}
        isDrawerHandle={isInDrawer}
      />
      <UpdateBanner />
      <h1 className="text-2xl font-bold">{session ? workoutDisplayName(session) : status?.name}</h1>
      {workout ? (
        <WorkoutBody workout={workout} onFinish={() => void handleFinish()} onSetCompleted={onSetCompleted} />
      ) : (
        Array.from({ length: LOADING_CARD_COUNT }, (_, index) => (
          <div key={index} aria-hidden="true" className="h-64 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
        ))
      )}
    </main>
  )
}

interface ActiveSessionPageProps {
  onSetCompleted?: (set: SetEntry) => void
}

export default function ActiveSessionPage({ onSetCompleted }: ActiveSessionPageProps) {
  const workout = useLiveQuery(loadActiveWorkout, [])
  // Earlier workouts are read once while this screen is open; the next visit reads them again.
  useEffect(() => forgetExercisePasts, [])
  // The status is two quick reads, so it is known well before every exercise's history has loaded.
  const status = useWorkoutStatus()
  const presentation = useWorkoutPresentation()
  const hasNoWorkout = workout === null || (workout === undefined && status === null)
  // On a phone the running workout is in the drawer: the tab's page only offers to start one, the drawer never does.
  if (presentation === 'drawer') return hasNoWorkout ? null : <ActiveWorkoutScreen status={status} workout={workout} onSetCompleted={onSetCompleted} />
  if (hasNoWorkout) return <WorkoutStartPanel />
  if (presentation === 'start-only') return null
  return <ActiveWorkoutScreen status={status} workout={workout} onSetCompleted={onSetCompleted} />
}
