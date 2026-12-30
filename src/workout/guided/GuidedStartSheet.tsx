import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import figureIdList from '@/exercises/exercise-figures.json'
import { ExerciseInfoSheet } from '@/exercises/ExerciseInfoSheet'
import { t } from '@/i18n/translate'
import { confirmAction } from '@/lib/confirm-action'
import { haptic } from '@/lib/haptics'
import { showToast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import ExercisePicker from '@/session/ExercisePicker'
import { getActiveSession } from '@/session/session-repo'
import { GUIDED_TARGETS, type GuidedTarget } from './exercise-traits'
import { FitStep } from './FitStep'
import { buildPlanItem, estimateMinutes, generatePlan, replacePlanItem, shufflePlan, swapOptions, type GuidedPlan, type GuidedPlanInput, type PlanItem, type PullKitTip } from './generator'
import { loadGuidedData } from './guided-data'
import { DEFAULT_GUIDED_FIT, loadGuidedFit, saveGuidedFit, type GuidedFit } from './guided-settings'
import { MuscleStep } from './MuscleStep'
import { PlanStep, type PlanRow } from './PlanStep'
import { describeTargets, orderedTargets, planName, PRESET_TARGETS, type PresetId } from './presets'
import { SavePlanSheet } from './SavePlanSheet'
import { savePlanAsTemplate, startGuidedWorkout } from './start-guided'

const FIGURE_IDS: ReadonlySet<string> = new Set(figureIdList)
const STEP_COUNT = 3
/** The toast host adds this to its distance from the bottom; the Finish page uses it the same way. */
const TOAST_OFFSET_VARIABLE = '--gs-finish-bar-height'
const FIRST_SEED = 1
/** A plan that fills this share of the time asked for, or less, is called short. */
const SHORT_PLAN_SHARE = 0.6
const SHEET_CLASS = 'h-[92dvh] gap-0 overflow-hidden px-0 pb-0 lg:h-[min(46rem,92dvh)] lg:pb-0'
const PRIMARY_BUTTON_CLASS = 'min-h-13 rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground active:opacity-90 disabled:opacity-40'
const HEADER_BUTTON_CLASS = 'flex size-11 shrink-0 items-center justify-center rounded-full active:bg-secondary'

type Step = 1 | 2 | 3
type Overlay = { kind: 'howTo'; exercise: Exercise } | { kind: 'pick'; key?: number } | { kind: 'save' }

interface GuidedStartSheetProps {
  onClose: () => void
  /** Called once the workout exists. The caller opens it. */
  onStarted: () => void
}

const STEP_TITLE_KEYS = { 1: 'workout.guided.muscles.title', 2: 'workout.guided.fit.title', 3: 'workout.guided.plan.title' } as const

function StepDots({ step }: { step: Step }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
      <p className="text-sm font-medium text-muted-foreground">{t('workout.guided.step', { step, total: STEP_COUNT })}</p>
      <div aria-hidden="true" className="flex gap-1.5">
        {Array.from({ length: STEP_COUNT }, (_, index) => (
          <span key={index} className={cn('h-1.5 w-8 rounded-full', index < step ? 'bg-primary' : 'bg-border')} />
        ))}
      </div>
    </div>
  )
}

/**
 * Start with help: three short steps (what to train, level and fit, the plan) that end in a workout
 * with fitting exercises already added.
 */
export function GuidedStartSheet({ onClose, onStarted }: GuidedStartSheetProps) {
  const navigate = useNavigate()
  const data = useLiveQuery(() => loadGuidedData(db), [])
  const storedFit = useLiveQuery(() => loadGuidedFit(db), [])
  const [chosenFit, setChosenFit] = useState<GuidedFit>()
  const fit = chosenFit ?? storedFit ?? DEFAULT_GUIDED_FIT
  const [step, setStep] = useState<Step>(1)
  const [targets, setTargets] = useState<ReadonlySet<GuidedTarget>>(new Set())
  const [isUnsure, setIsUnsure] = useState(false)
  const [seed, setSeed] = useState(FIRST_SEED)
  const [rows, setRows] = useState<PlanRow[]>([])
  const [uncovered, setUncovered] = useState<GuidedTarget[]>([])
  const [pullKitTip, setPullKitTip] = useState<PullKitTip>()
  const [isShortPlan, setIsShortPlan] = useState(false)
  const [pickedExercises, setPickedExercises] = useState<Exercise[]>([])
  const [overlay, setOverlay] = useState<Overlay>()
  const [announcement, setAnnouncement] = useState('')
  const [isStarting, setIsStarting] = useState(false)
  const nextKey = useRef(1)
  const shownInRow = useRef(new Map<number, Set<string>>())
  const headingRef = useRef<HTMLHeadingElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLElement>(null)

  const exerciseById = useMemo(() => new Map([...(data?.exercises ?? []), ...pickedExercises].map((exercise) => [exercise.id, exercise])), [data, pickedExercises])
  const items = rows.map((row) => row.item)

  // Each step starts at its heading: the cursor moves there and a screen reader says where you are.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    if (bodyRef.current) bodyRef.current.scrollTop = 0
  }, [step])

  function goToStep(next: Step) {
    setStep(next)
    setAnnouncement(`${t('workout.guided.step', { step: next, total: STEP_COUNT })}. ${t(STEP_TITLE_KEYS[next])}`)
  }

  function planInput(chosenTargets: ReadonlySet<GuidedTarget>, seedValue: number): GuidedPlanInput | undefined {
    if (!data) return undefined
    return { targets: orderedTargets(chosenTargets), ...fit, isEasy: isUnsure, exercises: data.exercises, favoriteIds: data.favoriteIds, doneCounts: data.doneCounts, figureIds: FIGURE_IDS, seed: seedValue }
  }

  function toRows(planItems: readonly PlanItem[]): PlanRow[] {
    return planItems.map((item) => ({ key: nextKey.current++, item }))
  }

  function showPlan(plan: GuidedPlan, seedValue: number) {
    shownInRow.current = new Map()
    setSeed(seedValue)
    setRows(toRows(plan.items))
    setUncovered(plan.uncovered)
    setPullKitTip(plan.pullKitTip)
    setIsShortPlan(!fit.equipment.includes('gym') && plan.items.length > 0 && plan.estimatedMinutes <= fit.minutes * SHORT_PLAN_SHARE)
  }

  function handleToggle(target: GuidedTarget) {
    const next = new Set(targets)
    if (!next.delete(target)) next.add(target)
    setTargets(next)
    setIsUnsure(false)
  }

  /** A quick pick lights its areas up and stays on this step: the person sees what it means and goes on with Next. */
  function handlePreset(preset: PresetId) {
    setTargets(new Set(PRESET_TARGETS[preset]))
    setIsUnsure(false)
  }

  /** "I am not sure" is the whole body with the simple, well-known exercises. Tapping it again takes it back. */
  function handleUnsure() {
    setTargets(isUnsure ? new Set() : new Set(GUIDED_TARGETS))
    setIsUnsure(!isUnsure)
  }

  function handleFitChange(next: GuidedFit) {
    setChosenFit(next)
    void saveGuidedFit(db, next)
  }

  function handleShowPlan() {
    const input = planInput(targets, FIRST_SEED)
    if (!input) return
    showPlan(generatePlan(input), FIRST_SEED)
    goToStep(3)
  }

  function handleShuffle() {
    const input = planInput(targets, seed)
    if (!input) return
    const current: GuidedPlan = { items, uncovered, estimatedMinutes: estimateMinutes(items) }
    const next = shufflePlan(input, current)
    showPlan(next.plan, next.seed)
    haptic('light')
    setAnnouncement(t('workout.guided.plan.shuffled', { count: next.plan.items.length }))
  }

  function handleRecommended() {
    const input = planInput(targets, FIRST_SEED)
    if (!input) return
    const plan = generatePlan(input)
    showPlan(plan, FIRST_SEED)
    setAnnouncement(t('workout.guided.plan.recommendedShown', { count: plan.items.length }))
  }

  function replaceRow(key: number, exercise: Exercise) {
    setRows((current) => current.map((row) => (row.key === key ? { key, item: replacePlanItem(row.item, exercise, fit.level) } : row)))
    setAnnouncement(t('workout.guided.plan.swapped', { name: exercise.name }))
  }

  /** One tap gives the next best exercise for the same area. Tapping on goes through them all, then starts over. */
  function handleSwap(key: number) {
    const index = rows.findIndex((row) => row.key === key)
    const input = planInput(targets, seed)
    if (index === -1 || !input) return
    const options = swapOptions(input, items, index)
    if (options.length === 0) return showToast(t('workout.guided.plan.noSwap'))
    const shown = shownInRow.current.get(key) ?? new Set<string>()
    shown.add(rows[index].item.exerciseId)
    const next = options.find((option) => !shown.has(option.id)) ?? options[0]
    if (options.every((option) => shown.has(option.id))) shown.clear()
    shown.add(next.id)
    shownInRow.current.set(key, shown)
    haptic('light')
    replaceRow(key, next)
  }

  function handlePicked(exercise: Exercise) {
    const key = overlay?.kind === 'pick' ? overlay.key : undefined
    setOverlay(undefined)
    setPickedExercises((current) => [...current, exercise])
    if (key !== undefined) return replaceRow(key, exercise)
    if (rows.some((row) => row.item.exerciseId === exercise.id)) return
    setRows((current) => [...current, ...toRows([buildPlanItem(exercise, fit.level)])])
  }

  function handleMove(key: number, direction: -1 | 1) {
    setRows((current) => {
      const index = current.findIndex((row) => row.key === key)
      const target = index + direction
      if (index === -1 || target < 0 || target >= current.length) return current
      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  function handleRemove(key: number) {
    const index = rows.findIndex((row) => row.key === key)
    if (index === -1) return
    const removed = rows[index]
    const name = exerciseById.get(removed.item.exerciseId)?.name ?? ''
    setRows((current) => current.filter((row) => row.key !== key))
    showToast({
      message: t('workout.guided.plan.removed', { name }),
      action: {
        label: t('common.undo'),
        onSelect: () => setRows((current) => (current.some((row) => row.key === key) ? current : [...current.slice(0, index), removed, ...current.slice(index)])),
      },
    })
  }

  async function handleStart() {
    if (isStarting || rows.length === 0) return
    setIsStarting(true)
    try {
      if (await getActiveSession(db)) return showToast(t('history.detail.finishFirst'))
      await startGuidedWorkout(db, planName(targets), items)
      haptic('success')
      onStarted()
    } catch {
      showToast(t('common.errors.generic'))
    } finally {
      setIsStarting(false)
    }
  }

  async function handleSave(name: string) {
    const template = await savePlanAsTemplate(db, name, items)
    setOverlay(undefined)
    showToast({ message: t('workout.guided.plan.saved'), action: { label: t('workout.guided.plan.savedView'), onSelect: () => viewTemplate(template.id) } })
  }

  /** "View" on the saved toast: the sheet gives way to the template, which now holds the plan. */
  function viewTemplate(templateId: string) {
    onClose()
    void navigate(`/templates/${templateId}`)
  }

  /** Closing with a plan on screen asks first: the plan is not kept anywhere. */
  async function requestClose() {
    if (step < STEP_COUNT || rows.length === 0) return onClose()
    const isConfirmed = await confirmAction({
      title: t('workout.guided.closeConfirm.title'),
      message: t('workout.guided.closeConfirm.message'),
      confirmLabel: t('workout.guided.closeConfirm.confirm'),
      isDestructive: false,
    })
    if (isConfirmed) onClose()
  }

  // Toasts (Undo after a removed row) sit above this sheet's buttons instead of on top of them.
  useEffect(() => {
    const footer = footerRef.current
    if (!footer) return
    const root = document.documentElement
    root.style.setProperty(TOAST_OFFSET_VARIABLE, `calc(${footer.offsetHeight}px - var(--gs-tab-bar-height, 0px))`)
    return () => {
      root.style.removeProperty(TOAST_OFFSET_VARIABLE)
    }
  }, [step])

  const pickedRow = overlay?.kind === 'pick' && overlay.key !== undefined ? rows.find((row) => row.key === overlay.key) : undefined
  const titleId = 'guided-step-title'
  return (
    <BottomSheet labelledBy={titleId} onClose={() => void requestClose()} onEscape={() => void requestClose()} isDismissable={false} className={SHEET_CLASS}>
      <header className="flex items-center gap-1 px-2 pb-2">
        {step > 1 ? (
          <button type="button" aria-label={t('common.back')} onClick={() => goToStep((step - 1) as Step)} className={HEADER_BUTTON_CLASS}>
            <ChevronLeft aria-hidden="true" className="size-6" />
          </button>
        ) : (
          <span aria-hidden="true" className="size-11 shrink-0" />
        )}
        <StepDots step={step} />
        <button type="button" aria-label={t('workout.guided.close')} onClick={() => void requestClose()} className={HEADER_BUTTON_CLASS}>
          <X aria-hidden="true" className="size-6" />
        </button>
      </header>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <div ref={bodyRef} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 pb-4 [@media(max-height:619px)]:gap-2">
        <h2 id={titleId} ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none [@media(max-height:619px)]:text-xl">
          {step === STEP_COUNT && rows.length > 0 ? describeTargets(targets) : t(STEP_TITLE_KEYS[step])}
        </h2>
        {step === 1 && <MuscleStep targets={targets} isUnsure={isUnsure} suggestion={data?.suggestion} onToggle={handleToggle} onPreset={handlePreset} onUnsure={handleUnsure} />}
        {step === 2 && <FitStep fit={fit} training={describeTargets(targets)} onChange={handleFitChange} />}
        {step === 3 && (
          <PlanStep
            rows={rows}
            exerciseById={exerciseById}
            estimatedMinutes={estimateMinutes(items)}
            uncovered={uncovered}
            pullKitTip={pullKitTip}
            isShort={isShortPlan}
            isBeginner={fit.level === 'beginner'}
            isRecommended={seed === FIRST_SEED}
            onRecommended={handleRecommended}
            onShuffle={handleShuffle}
            onSwap={handleSwap}
            onPickOther={(key) => setOverlay({ kind: 'pick', key })}
            onHowTo={(exercise) => setOverlay({ kind: 'howTo', exercise })}
            onMove={handleMove}
            onRemove={handleRemove}
            onAdd={() => setOverlay({ kind: 'pick' })}
            onChangeFit={() => goToStep(2)}
          />
        )}
      </div>
      <footer
        ref={footerRef}
        className={cn(
          'flex flex-col gap-1 border-t border-border px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:pb-3',
          // A short phone puts Save beside Start, so the plan keeps four rows in view.
          step === STEP_COUNT && '[@media(max-height:619px)]:flex-row-reverse [@media(max-height:619px)]:items-center [@media(max-height:619px)]:gap-2',
        )}
      >
        {step === 1 && (
          <button type="button" disabled={targets.size === 0} onClick={() => goToStep(2)} className={PRIMARY_BUTTON_CLASS}>
            {targets.size === 0 ? t('workout.guided.muscles.pickFirst') : t('workout.guided.next')}
          </button>
        )}
        {step === 2 && (
          <button type="button" disabled={!data} onClick={handleShowPlan} className={PRIMARY_BUTTON_CLASS}>
            {t('workout.guided.fit.show')}
          </button>
        )}
        {step === 3 && (
          <>
            <button type="button" disabled={rows.length === 0 || isStarting} onClick={() => void handleStart()} className={cn(PRIMARY_BUTTON_CLASS, '[@media(max-height:619px)]:flex-1 [@media(max-height:619px)]:px-2 [@media(max-height:619px)]:text-base')}>
              {t('workout.guided.plan.start')}
            </button>
            <button type="button" disabled={rows.length === 0} onClick={() => setOverlay({ kind: 'save' })} className="min-h-11 rounded-xl font-semibold leading-tight text-primary disabled:opacity-40 [@media(max-height:619px)]:px-1 [@media(max-height:619px)]:text-sm">
              {t('workout.guided.plan.save')}
            </button>
          </>
        )}
      </footer>
      {overlay?.kind === 'howTo' && <ExerciseInfoSheet exercise={overlay.exercise} initialTab="howTo" onClose={() => setOverlay(undefined)} />}
      {overlay?.kind === 'save' && <SavePlanSheet suggestedName={planName(targets)} onSave={handleSave} onClose={() => setOverlay(undefined)} />}
      {overlay?.kind === 'pick' &&
        createPortal(
          <ExercisePicker
            onPick={handlePicked}
            onClose={() => setOverlay(undefined)}
            title={pickedRow?.item.isWarmup ? t('session.warmup.pickTitle') : undefined}
            initialGroup={pickedRow?.item.isWarmup ? 'cardio' : undefined}
            excludeExerciseId={pickedRow?.item.exerciseId}
            pickAction={pickedRow ? 'replace' : 'add'}
          />,
          document.body,
        )}
    </BottomSheet>
  )
}
