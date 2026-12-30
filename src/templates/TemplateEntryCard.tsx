import { Link2, Minus, Plus, Trash2, Unlink } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Exercise, Muscle } from '@/db/types'
import { HowToButton } from '@/exercises/HowToButton'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { MAX_TEMPLATE_SETS, MIN_TEMPLATE_SETS } from './template-repo'
import type { TemplateEntry } from './use-template-rows'

const STEP_BUTTON = 'flex size-11 shrink-0 items-center justify-center rounded-full active:bg-muted disabled:opacity-30'

interface SetStepperProps {
  sets: number
  onChange: (sets: number) => void
}

function SetStepper({ sets, onChange }: SetStepperProps) {
  return (
    <div className="flex items-center rounded-full bg-secondary">
      <button type="button" aria-label={t('templates.editor.fewerSets')} disabled={sets <= MIN_TEMPLATE_SETS} onClick={() => onChange(sets - 1)} className={STEP_BUTTON}>
        <Minus aria-hidden="true" className="size-5" />
      </button>
      <span aria-label={t('templates.editor.sets')} className="min-w-14 text-center text-sm font-semibold tabular-nums">
        {t('templates.setCount', { count: sets })}
      </span>
      <button type="button" aria-label={t('templates.editor.moreSets')} disabled={sets >= MAX_TEMPLATE_SETS} onClick={() => onChange(sets + 1)} className={STEP_BUTTON}>
        <Plus aria-hidden="true" className="size-5" />
      </button>
    </div>
  )
}

interface WarmupSwitchProps {
  isOn: boolean
  onChange: (isOn: boolean) => void
}

function WarmupSwitch({ isOn, onChange }: WarmupSwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={isOn} onClick={() => onChange(!isOn)} className="flex min-h-11 items-center gap-2 text-sm">
      {t('templates.editor.warmupFirst')}
      <span aria-hidden="true" className={cn('flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150', isOn ? 'bg-primary' : 'bg-muted-foreground/40')}>
        <span className={cn('size-6 rounded-full bg-background shadow-sm transition-transform duration-150', isOn && 'translate-x-5')} />
      </span>
    </button>
  )
}

interface TemplateEntryCardProps {
  entry: TemplateEntry
  name: string
  muscles?: Muscle[]
  /** The exercise itself, once it is known, for the how-to button. */
  exercise?: Exercise
  /** The drag grip from the sortable list. */
  handle: ReactNode
  supersetLabel?: string
  /** Undefined on the last exercise, which has no next one to link with. */
  isLinkedToNext?: boolean
  onSetsChange: (sets: number) => void
  onWarmupChange: (isOn: boolean) => void
  onToggleSuperset: () => void
  onRemove: () => void
  /** Called when the card has been swiped away; the caller removes it once the slide has played. */
  onSwipedAway: () => void
}

/** One exercise in the template editor: drag to reorder, swipe left to remove, set count, warm-up and superset. */
export function TemplateEntryCard({
  entry,
  name,
  muscles,
  exercise,
  handle,
  supersetLabel,
  isLinkedToNext,
  onSetsChange,
  onWarmupChange,
  onToggleSuperset,
  onRemove,
  onSwipedAway,
}: TemplateEntryCardProps) {
  return (
    <SwipeToDelete
      onDelete={onSwipedAway}
      label={t('templates.editor.remove')}
      className={cn('rounded-2xl border border-border bg-card', supersetLabel && 'border-l-4 border-l-primary')}
    >
      <div className="flex flex-col py-1.5 pl-3 pr-1">
        {supersetLabel && <p className="pt-1 text-xs font-bold uppercase tracking-wide text-primary">{supersetLabel}</p>}
        <div className="flex items-center gap-3">
          <ExerciseThumb exerciseId={entry.exerciseId} name={name} muscles={muscles} className={exercise ? 'max-[359px]:hidden' : undefined} />
          <span className="min-w-0 flex-1 py-1 font-semibold leading-snug [overflow-wrap:anywhere]">{name}</span>
          {exercise && <HowToButton exercise={exercise} size="sm" isShort />}
          {handle}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 pr-2">
          <SetStepper sets={entry.sets} onChange={onSetsChange} />
          <WarmupSwitch isOn={(entry.warmupSets ?? 0) > 0} onChange={onWarmupChange} />
        </div>
        <div className="flex items-center justify-between gap-2 pr-1">
          {isLinkedToNext === undefined ? (
            <span />
          ) : (
            <button type="button" aria-pressed={isLinkedToNext} onClick={onToggleSuperset} className="flex min-h-11 items-center gap-2 text-left text-sm font-medium text-primary">
              {isLinkedToNext ? <Unlink aria-hidden="true" className="size-4 shrink-0" /> : <Link2 aria-hidden="true" className="size-4 shrink-0" />}
              {isLinkedToNext ? t('templates.editor.unlink') : t('templates.editor.superset')}
            </button>
          )}
          <button
            type="button"
            aria-label={t('templates.editor.removeLabel', { name })}
            onClick={onRemove}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted-foreground active:bg-secondary"
          >
            <Trash2 aria-hidden="true" className="size-4" />
            {t('templates.editor.remove')}
          </button>
        </div>
      </div>
    </SwipeToDelete>
  )
}
