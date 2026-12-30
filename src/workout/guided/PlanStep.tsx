import { formatSets } from './format-sets'
import { ArrowLeftRight, Ellipsis, Play, Plus, Shuffle } from 'lucide-react'
import { useState } from 'react'
import { ActionSheet } from '@/components/ActionSheet'
import type { Exercise } from '@/db/types'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import type { GuidedTarget } from './exercise-traits'
import type { PlanItem } from './generator'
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
  /** The plan came out much shorter than the time asked for, because little fits the equipment. */
  isShort: boolean
  isBeginner: boolean
  onShuffle: () => void
  onSwap: (key: number) => void
  onPickOther: (key: number) => void
  onHowTo: (exercise: Exercise) => void
  onMove: (key: number, direction: -1 | 1) => void
  onRemove: (key: number) => void
  onAdd: () => void
  onChangeFit: () => void
}

const ICON_BUTTON_CLASS = 'flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-secondary'

const NBSP = '\u00a0'

interface PlanRowViewProps extends Pick<PlanStepProps, 'onSwap' | 'onHowTo' | 'onRemove'> {
  row: PlanRow
  exercise: Exercise
  onMore: () => void
}

function PlanRowView({ row, exercise, onSwap, onHowTo, onRemove, onMore }: PlanRowViewProps) {
  const { item, key } = row
  // Non-breaking spaces keep "3 × 8 to 10" whole on a narrow phone; the line may only break before the dot.
  const sets = formatSets(item).replaceAll(' ', NBSP)
  const detail = item.target ? `${sets} ·${NBSP}${t(`workout.guided.targets.${item.target}`)}` : sets
  return (
    <SwipeToDelete as="li" label={t('workout.guided.plan.remove')} onDelete={() => onRemove(key)} className="rounded-xl border border-border bg-card">
      <div className="flex items-center gap-1 py-1 pl-2 pr-1">
        <button
          type="button"
          data-how-to
          aria-haspopup="dialog"
          aria-label={t('exercises.info.howToLabel', { name: exercise.name })}
          onClick={() => onHowTo(exercise)}
          className="relative flex min-h-13 shrink-0 items-center pr-1.5"
        >
          <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} />
          <span aria-hidden="true" className="absolute right-0 bottom-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
            <Play className="size-2.5 translate-x-px fill-current" />
          </span>
        </button>
        <div className="flex min-w-0 flex-1 flex-col py-1 pl-1">
          <span className="font-semibold leading-snug">{exercise.name}</span>
          <span className="text-sm text-muted-foreground tabular-nums">{detail}</span>
          {item.warmupSets > 0 && <span className="text-sm text-muted-foreground">{t('workout.guided.plan.warmup', { count: item.warmupSets })}</span>}
        </div>
        <button type="button" aria-label={t('workout.guided.plan.swap', { name: exercise.name })} onClick={() => onSwap(key)} className={ICON_BUTTON_CLASS}>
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
export function PlanStep({ rows, exerciseById, estimatedMinutes, uncovered, isShort, isBeginner, onShuffle, onSwap, onPickOther, onHowTo, onMove, onRemove, onAdd, onChangeFit }: PlanStepProps) {
  const [menuKey, setMenuKey] = useState<number>()
  const menuIndex = rows.findIndex((row) => row.key === menuKey)
  const menuExercise = menuIndex === -1 ? undefined : exerciseById.get(rows[menuIndex].item.exerciseId)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {t('templates.exerciseCount', { count: rows.length })} · {t('workout.guided.plan.about', { count: estimatedMinutes })}
        </p>
        <button type="button" onClick={onShuffle} className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold active:bg-secondary">
          <Shuffle aria-hidden="true" className="size-4" />
          {t('workout.guided.plan.shuffle')}
        </button>
      </div>
      {isBeginner && rows.length > 0 && <p className="text-sm text-muted-foreground">{t('workout.guided.plan.beginnerTip')}</p>}
      {rows.length === 0 && <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-muted-foreground">{t('workout.guided.plan.empty')}</p>}
      {rows.length > 0 && uncovered.length > 0 && <p className="text-sm text-muted-foreground">{t('workout.guided.plan.uncovered', { muscles: listTargets(uncovered) })}</p>}
      {rows.length > 0 && uncovered.length === 0 && isShort && <p className="text-sm text-muted-foreground">{t('workout.guided.plan.short')}</p>}
      {(rows.length === 0 || uncovered.length > 0 || isShort) && (
        <button type="button" onClick={onChangeFit} className="min-h-11 self-start rounded-full border border-border bg-card px-4 text-sm font-semibold active:bg-secondary">
          {t('workout.guided.plan.changeFit')}
        </button>
      )}
      <ol aria-label={t('workout.guided.plan.list')} className="flex flex-col gap-2">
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
      {rows.length > 0 && <p className="text-center text-sm text-muted-foreground">{t('workout.guided.plan.howHint')}</p>}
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
