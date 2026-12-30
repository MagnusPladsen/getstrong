import { Link2, Minus, Plus, Trash2, Unlink } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import type { Exercise, Muscle } from '@/db/types'
import { hasHowToContent } from '@/exercises/how-to-content'
import { HowToThumb } from '@/exercises/HowToThumb'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { MAX_TARGET_REPS, MAX_TEMPLATE_SETS, MIN_TEMPLATE_SETS } from './template-repo'
import type { TemplateEntry } from './use-template-rows'

/** Exercises counted in reps. Timed and distance exercises have no rep target. */
const REP_SET_TYPES: ReadonlySet<string> = new Set(['weight_reps', 'bodyweight_reps'])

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

const REPS_INPUT = 'h-11 w-14 rounded-xl border border-border bg-background text-center text-base font-semibold tabular-nums'

/** Reads a typed rep count: empty or anything out of range means none. */
function parseReps(text: string): number | undefined {
  const value = Number(text)
  return /^\d+$/.test(text.trim()) && value >= 1 && value <= MAX_TARGET_REPS ? value : undefined
}

interface TargetRepsProps {
  name: string
  reps?: number
  repsTo?: number
  onChange: (reps: number | undefined, repsTo: number | undefined) => void
}

/** The reps to aim for in each working set: one number, or a range such as 8 to 12. Both fields may stay empty. */
function TargetReps({ name, reps, repsTo, onChange }: TargetRepsProps) {
  const labelId = useId()
  // While a field is being typed in, the typed text shows; otherwise the stored target does (also after Undo or a sync).
  const [draft, setDraft] = useState<{ low: string; high: string }>()
  const stored = { low: reps === undefined ? '' : String(reps), high: repsTo === undefined ? '' : String(repsTo) }
  const { low, high } = draft ?? stored
  const setLow = (text: string) => setDraft({ low: text, high })
  const setHigh = (text: string) => setDraft({ low, high: text })
  const commit = () => {
    if (!draft) return
    const nextLow = parseReps(draft.low)
    const nextHigh = parseReps(draft.high)
    setDraft(undefined)
    // A range that runs backwards or a lone top number is tidied by the caller before it is saved.
    onChange(nextLow, nextHigh)
  }
  return (
    <div role="group" aria-labelledby={labelId} className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1 pr-2 pt-1 text-sm">
      <span id={labelId} className="mr-auto">
        {t('templates.editor.targetReps')}
      </span>
      <input
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={3}
        value={low}
        placeholder={NO_TARGET}
        aria-label={t('templates.editor.targetRepsFrom', { name })}
        onChange={(event) => setLow(event.target.value)}
        onBlur={commit}
        className={REPS_INPUT}
      />
      <span aria-hidden="true" className="text-muted-foreground">
        {t('templates.editor.targetRepsTo')}
      </span>
      <input
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={3}
        value={high}
        placeholder={NO_TARGET}
        aria-label={t('templates.editor.targetRepsUpTo', { name })}
        onChange={(event) => setHigh(event.target.value)}
        onBlur={commit}
        className={REPS_INPUT}
      />
    </div>
  )
}

const NO_TARGET = '\u2013'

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
  onTargetRepsChange: (reps: number | undefined, repsTo: number | undefined) => void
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
  onTargetRepsChange,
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
          {/* The picture is the how-to button when there is something to show. */}
          {exercise && hasHowToContent(exercise) ? (
            <HowToThumb exercise={exercise} badgeRingClassName="ring-card" className="pr-0" />
          ) : (
            <ExerciseThumb exerciseId={entry.exerciseId} name={name} muscles={muscles} />
          )}
          <span className="min-w-0 flex-1 py-1 font-semibold leading-snug hyphens-auto [overflow-wrap:anywhere]">{name}</span>
          {handle}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 pr-2">
          <SetStepper sets={entry.sets} onChange={onSetsChange} />
          <WarmupSwitch isOn={(entry.warmupSets ?? 0) > 0} onChange={onWarmupChange} />
        </div>
        {exercise && REP_SET_TYPES.has(exercise.setType) && <TargetReps name={name} reps={entry.reps} repsTo={entry.repsTo} onChange={onTargetRepsChange} />}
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
