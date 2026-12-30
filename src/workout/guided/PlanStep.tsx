import { formatSets } from './format-sets'
import { ArrowLeftRight, Ellipsis, Play, Plus, Shuffle, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { ActionSheet } from '@/components/ActionSheet'
import type { Exercise } from '@/db/types'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import type { GuidedTarget } from './exercise-traits'
import type { PlanItem, PullKitTip } from './generator'
import { listTargets } from './presets'

/** A plan row with a key that stays the same when its exercise is swapped. */
export interface PlanRow {
  key: number
  item: PlanItem
}

interface PlanStepProps {
  rows: readonly PlanRow[]
  exerciseById: ReadonlyMap<string, Exercise>
  estimatedMinutes: number
  uncovered: readonly GuidedTarget[]
  /** Back or biceps were asked for and the equipment has nothing to pull on. */
  pullKitTip?: PullKitTip
  /** The plan came out much shorter than the time asked for, because little fits the equipment. */
  isShort: boolean
  isBeginner: boolean
  /** The first plan for these answers is on screen, not one from "Try another plan". */
  isRecommended: boolean
  /** Brings the first, recommended plan back. */
  onRecommended: () => void
  onShuffle: () => void
  onSwap: (key: number) => void
  onPickOther: (key: number) => void
  onHowTo: (exercise: Exercise) => void
  onMove: (key: number, direction: -1 | 1) => void
  onRemove: (key: number) => void
  onAdd: () => void
  onChangeFit: () => void
}

/** Under 360px the icons go, so "Try another plan" and "Change level" still share one line. */
const CHIP_BUTTON_CLASS =
  'flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-semibold active:bg-secondary [@media(max-width:359px)]:px-2.5 [@media(max-width:359px)]:[&_svg]:hidden'
const ICON_BUTTON_CLASS = 'flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-secondary'

/** A 320px phone has no room for two icon buttons beside the name: Swap stays in the row's menu there. */
const SWAP_BUTTON_CLASS = '[@media(max-width:359px)]:hidden'

const NBSP = '\u00a0'
const SECONDS_PER_MINUTE = 60
/** The pull tip already says why back and biceps come up short, so they are not named a second time. */
const PULL_TARGETS: ReadonlySet<GuidedTarget> = new Set(['back', 'biceps'])

/**
 * A name takes two lines at most. On a short phone the row's text is one size smaller, so four rows with long
 * Polish names still fit above the buttons and two bench presses do not end in the same "…".
 */
const NAME_CLASS = 'line-clamp-2 font-semibold leading-tight [@media(max-height:619px)]:text-sm [@media(max-height:619px)]:leading-tight'
const DETAIL_CLASS = 'text-sm text-muted-foreground [@media(max-height:619px)]:text-xs'

/** "5 min easy" for a timed warm-up, the usual "3 × 20 to 30" for one counted in reps. */
function warmupDetail(item: PlanItem): string {
  if (item.durationSec === undefined) return formatSets(item)
  return t('workout.guided.plan.warmupTime', { count: Math.round(item.durationSec / SECONDS_PER_MINUTE) })
}

interface PlanRowViewProps extends Pick<PlanStepProps, 'onSwap' | 'onHowTo' | 'onRemove'> {
  row: PlanRow
  exercise: Exercise
  onMore: () => void
}

function PlanRowView({ row, exercise, onSwap, onHowTo, onRemove, onMore }: PlanRowViewProps) {
  const { item, key } = row
  // Non-breaking spaces keep "3 × 8 to 10" whole on a narrow phone; the line may only break before the dot.
  const sets = (item.isWarmup ? warmupDetail(item) : formatSets(item)).replaceAll(' ', NBSP)
  const detail = item.target && !item.isWarmup ? `${sets} ·${NBSP}${t(`workout.guided.targets.${item.target}`)}` : sets
  return (
    <SwipeToDelete as="li" label={t('workout.guided.plan.remove')} onDelete={() => onRemove(key)} className="rounded-xl border border-border bg-card">
      <div data-plan-row className="flex items-center gap-1 py-0.5 pl-2 pr-1 [@media(max-height:619px)]:py-0">
        <button
          type="button"
          data-how-to
          aria-haspopup="dialog"
          aria-label={t('exercises.info.howToLabel', { name: exercise.name })}
          onClick={() => onHowTo(exercise)}
          className="relative flex min-h-12 shrink-0 items-center pr-1.5"
        >
          <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} />
          <span aria-hidden="true" className="absolute right-0 bottom-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
            <Play className="size-2.5 translate-x-px fill-current" />
          </span>
        </button>
        <div className="flex min-w-0 flex-1 flex-col py-0.5 pl-1">
          <span title={exercise.name} className={NAME_CLASS}>
            {exercise.name}
          </span>
          <span className={cn(DETAIL_CLASS, 'tabular-nums')}>
            {/* The line may only break after the dot, never before it. */}
            {item.isWarmup && <span className="font-semibold text-primary">{`${t('workout.guided.plan.warmupLabel')}${NBSP}· `}</span>}
            {detail}
          </span>
          {item.warmupSets > 0 && <span className={DETAIL_CLASS}>{t('workout.guided.plan.warmup', { count: item.warmupSets })}</span>}
        </div>
        <button type="button" aria-label={t('workout.guided.plan.swap', { name: exercise.name })} onClick={() => onSwap(key)} className={cn(ICON_BUTTON_CLASS, SWAP_BUTTON_CLASS)}>
          <ArrowLeftRight aria-hidden="true" className="size-5" />
        </button>
        <button type="button" aria-haspopup="dialog" aria-label={t('workout.guided.plan.more', { name: exercise.name })} onClick={onMore} className={cn(ICON_BUTTON_CLASS, '-ml-1.5')}>
          <Ellipsis aria-hidden="true" className="size-5" />
        </button>
      </div>
    </SwipeToDelete>
  )
}

/** Step 3: the suggested workout. Every row can be swapped, moved or removed before the workout starts. */
export function PlanStep({ rows, exerciseById, estimatedMinutes, uncovered, pullKitTip, isShort, isBeginner, isRecommended, onRecommended, onShuffle, onSwap, onPickOther, onHowTo, onMove, onRemove, onAdd, onChangeFit }: PlanStepProps) {
  const [menuKey, setMenuKey] = useState<number>()
  const menuIndex = rows.findIndex((row) => row.key === menuKey)
  const menuExercise = menuIndex === -1 ? undefined : exerciseById.get(rows[menuIndex].item.exerciseId)
  const otherUncovered = pullKitTip ? uncovered.filter((target) => !PULL_TARGETS.has(target)) : uncovered

  return (
    <div className="flex flex-col gap-2">
      <p data-plan-summary className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{isRecommended ? t('workout.guided.plan.recommended') : t('workout.guided.plan.otherPlan')}</span>
        {/* The list shows how many there are; a 320px phone keeps this to one line. */}
        <span className="[@media(max-width:359px)]:hidden"> · {t('templates.exerciseCount', { count: rows.length })}</span> · {t('workout.guided.plan.about', { count: estimatedMinutes })}
      </p>
      <div className="flex flex-wrap gap-2 [@media(max-width:359px)]:gap-1.5">
        <button type="button" onClick={onShuffle} className={CHIP_BUTTON_CLASS}>
          <Shuffle aria-hidden="true" className="size-4 shrink-0" />
          {t('workout.guided.plan.shuffle')}
        </button>
        <button type="button" aria-label={t('workout.guided.plan.changeFit')} onClick={onChangeFit} className={CHIP_BUTTON_CLASS}>
          <SlidersHorizontal aria-hidden="true" className="size-4 shrink-0" />
          {t('workout.guided.plan.changeLevel')}
        </button>
        {!isRecommended && (
          <button type="button" onClick={onRecommended} className={cn(CHIP_BUTTON_CLASS, 'border-primary/60 text-primary')}>
            {t('workout.guided.plan.backToRecommended')}
          </button>
        )}
      </div>
      {rows.length === 0 && <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-muted-foreground">{t('workout.guided.plan.empty')}</p>}
      {rows.length > 0 && otherUncovered.length > 0 && <p className="text-sm text-muted-foreground">{t('workout.guided.plan.uncovered', { muscles: listTargets(otherUncovered) })}</p>}
      {pullKitTip && (
        <p data-pull-kit-tip className="rounded-xl border border-border bg-secondary/50 px-3 py-2 text-sm [@media(max-height:619px)]:px-2.5 [@media(max-height:619px)]:py-1.5 [@media(max-height:619px)]:text-xs">
          {t(`workout.guided.plan.pullKitTip.${pullKitTip}`)}
        </p>
      )}
      {rows.length > 0 && uncovered.length === 0 && !pullKitTip && isShort && <p className="text-sm text-muted-foreground">{t('workout.guided.plan.short')}</p>}
      <ol aria-label={t('workout.guided.plan.list')} className="flex flex-col gap-1.5 [@media(max-height:619px)]:gap-1">
        {rows.map((row) => {
          const exercise = exerciseById.get(row.item.exerciseId)
          if (!exercise) return null
          return <PlanRowView key={row.key} row={row} exercise={exercise} onSwap={onSwap} onHowTo={onHowTo} onRemove={onRemove} onMore={() => setMenuKey(row.key)} />
        })}
      </ol>
      <button type="button" onClick={onAdd} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm font-semibold text-muted-foreground active:bg-secondary">
        <Plus aria-hidden="true" className="size-4" />
        {t('workout.guided.plan.add')}
      </button>
      {rows.length > 0 && (
        <p className="text-center text-sm text-muted-foreground">
          {isBeginner && `${t('workout.guided.plan.beginnerTip')} `}
          {t('workout.guided.plan.howHint')}
        </p>
      )}
      {menuKey !== undefined && menuExercise && (
        <ActionSheet
          title={menuExercise.name}
          onClose={() => setMenuKey(undefined)}
          groups={[
            [
              { label: t('workout.guided.plan.swapNext'), onSelect: () => onSwap(menuKey) },
              { label: t('workout.guided.plan.pickOther'), onSelect: () => onPickOther(menuKey) },
              { label: t('workout.guided.plan.howTo'), onSelect: () => onHowTo(menuExercise) },
            ],
            [
              { label: t('workout.guided.plan.moveUp'), isDisabled: menuIndex === 0, onSelect: () => onMove(menuKey, -1) },
              { label: t('workout.guided.plan.moveDown'), isDisabled: menuIndex === rows.length - 1, onSelect: () => onMove(menuKey, 1) },
            ],
            [{ label: t('workout.guided.plan.remove'), isDestructive: true, onSelect: () => onRemove(menuKey) }],
          ]}
        />
      )}
    </div>
  )
}
