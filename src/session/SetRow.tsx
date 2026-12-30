import { ArrowDown, ArrowUp, Check, Trash2 } from 'lucide-react'
import { useState, type CSSProperties, type KeyboardEvent } from 'react'
import { ActionSheet } from '@/components/ActionSheet'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { SET_KINDS, type SetEntry, type SetKind, type SetType, type SetValues } from '@/db/types'
import { t } from '@/i18n/translate'
import { formatDuration, parseDuration, parseNumberInput, parseWholeNumberInput } from '@/lib/parse-number'
import { useDraft } from '@/lib/use-draft'
import { displayToKg, kgToDisplay, type WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { formatPrevious, PREVIOUS_PART_SEPARATOR } from './prefill'
import { getSetKind, setKindLabel } from './set-kind'

type SetPatch = Partial<SetValues>
export type MoveDirection = 'up' | 'down'

interface FieldDefinition {
  label: string
  inputMode: 'decimal' | 'numeric'
  /** Grey hint in an empty field, for values whose format is not obvious. */
  placeholder?: string
  format: (set: SetEntry) => string
  parse: (raw: string) => SetPatch | undefined
  clear: SetPatch
  /** Times run long ("1:02:05"), so their column gets more room than a weight or rep count. */
  isWide?: boolean
}

const METRES_PER_KM = 1000
const TIME_PLACEHOLDER = '0:00'
/** From "1:02:05" on, a value is drawn a little tighter so it fits its field on a small phone. */
const LONG_VALUE_LENGTH = 7

function formatOptional(value: number | undefined, toText: (value: number) => string = String): string {
  return value === undefined ? '' : toText(value)
}

function parseInto<Key extends keyof SetPatch>(
  key: Key,
  parse: (raw: string) => number | undefined,
  toStored: (value: number) => number = (value) => value,
) {
  return (raw: string): SetPatch | undefined => {
    const value = parse(raw)
    return value === undefined ? undefined : { [key]: toStored(value) }
  }
}

function weightField(label: string, unit: WeightUnit): FieldDefinition {
  return {
    label,
    inputMode: 'decimal',
    format: (set) => formatOptional(set.weightKg, (kg) => String(kgToDisplay(kg, unit))),
    parse: parseInto('weightKg', parseNumberInput, (value) => displayToKg(value, unit)),
    clear: { weightKg: undefined },
  }
}

function repsField(): FieldDefinition {
  return {
    label: t('session.setTable.reps'),
    inputMode: 'numeric',
    format: (set) => formatOptional(set.reps),
    parse: parseInto('reps', parseWholeNumberInput),
    clear: { reps: undefined },
  }
}

function timeField(): FieldDefinition {
  return {
    label: t('session.setTable.time'),
    inputMode: 'decimal',
    placeholder: TIME_PLACEHOLDER,
    isWide: true,
    format: (set) => formatOptional(set.durationSec, formatDuration),
    parse: parseInto('durationSec', parseDuration),
    clear: { durationSec: undefined },
  }
}

function distanceField(): FieldDefinition {
  return {
    label: t('session.setTable.km'),
    inputMode: 'decimal',
    format: (set) => formatOptional(set.distanceM, (metres) => String(metres / METRES_PER_KM)),
    parse: parseInto('distanceM', parseNumberInput, (km) => Math.round(km * METRES_PER_KM)),
    clear: { distanceM: undefined },
  }
}

function metresField(): FieldDefinition {
  return {
    label: t('session.setTable.metres'),
    inputMode: 'decimal',
    format: (set) => formatOptional(set.distanceM),
    parse: parseInto('distanceM', parseNumberInput, (metres) => Math.round(metres)),
    clear: { distanceM: undefined },
  }
}

function getSetFields(setType: SetType, unit: WeightUnit): FieldDefinition[] {
  switch (setType) {
    case 'weight_reps':
      return [weightField(unit, unit), repsField()]
    case 'bodyweight_reps':
      return [weightField(`+${unit}`, unit), repsField()]
    case 'time':
      return [timeField()]
    case 'distance_time':
      return [distanceField(), timeField()]
    case 'weight_distance':
      return [weightField(unit, unit), metresField()]
  }
}

interface SetFieldInputProps {
  field: FieldDefinition
  set: SetEntry
  setNumber: number
  isLast: boolean
  describedBy?: string
  onSave: (patch: SetPatch) => void
  /** Runs after Enter on the row's last field, once the keyboard is closed and the value saved. */
  onSubmitRow: () => void
}

/** Enter moves to the next field in the row. After the last one it closes the keyboard (which saves the value) and submits the row. */
function advanceOnEnter(event: KeyboardEvent<HTMLInputElement>, onSubmitRow: () => void) {
  if (event.key !== 'Enter') return
  const fields = [...(event.currentTarget.closest('[role="row"]')?.querySelectorAll<HTMLInputElement>('input[data-set-field]') ?? [])]
  const next = fields[fields.indexOf(event.currentTarget) + 1]
  if (next) return next.focus()
  event.currentTarget.blur()
  onSubmitRow()
}

function SetFieldInput({ field, set, setNumber, isLast, describedBy, onSave, onSubmitRow }: SetFieldInputProps) {
  const storedText = field.format(set)
  const [draft, setDraft] = useDraft(storedText)
  const isSuggested = set.isPrefilled === true && !set.done && draft === storedText

  function handleBlur() {
    const trimmedDraft = draft.trim()
    if (trimmedDraft === storedText) return
    if (trimmedDraft === '') return onSave(field.clear)
    const patch = field.parse(trimmedDraft)
    if (patch) onSave(patch)
    else setDraft(storedText)
  }

  return (
    <input
      type="text"
      data-set-field
      inputMode={field.inputMode}
      enterKeyHint={isLast ? 'done' : 'next'}
      autoComplete="off"
      aria-label={t('session.setRow.field', { number: setNumber, field: field.label })}
      aria-describedby={describedBy}
      value={draft}
      placeholder={set.done ? undefined : field.placeholder}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={handleBlur}
      onKeyDown={(event) => advanceOnEnter(event, onSubmitRow)}
      className={cn(
        'h-11 w-full min-w-0 scroll-mt-24 scroll-mb-24 rounded-lg border text-center text-base font-semibold tabular-nums outline-none',
        draft.length >= LONG_VALUE_LENGTH && 'tracking-tighter',
        'transition-colors duration-150 placeholder:font-normal placeholder:text-muted-foreground/60 focus:border-primary focus:bg-background focus:text-foreground',
        set.done ? 'border-transparent bg-transparent' : 'border-border bg-background',
        isSuggested && 'font-medium text-muted-foreground',
      )}
    />
  )
}

/**
 * Column widths shared by the header and every row, so they line up without a real table.
 * Last time's numbers get their width first: the fields only grow once "77.5 × 9" fits.
 * With the RPE column the fields and the set badge are narrower, so "102.5 × 10" fits on one line on a normal phone.
 * Where it still does not fit, Prev goes on two lines instead of being cut off.
 */
function setGridStyle(fields: FieldDefinition[], showRpe: boolean): CSSProperties {
  const columns = showRpe
    ? [
        '1.75rem',
        'minmax(clamp(2.75rem, 100vw - 17.25rem, 4.75rem), 1fr)',
        // The first field holds the weight, which can be as long as "102.5".
        ...fields.map((field, index) => (field.isWide || index === 0 ? 'minmax(2.75rem, 3.5rem)' : 'minmax(2.5rem, 2.9rem)')),
        'clamp(2.125rem, 100vw - 18rem, 2.25rem)',
        '2.75rem',
      ]
    : ['2.25rem', 'minmax(4.5rem, 1fr)', `repeat(${fields.length}, minmax(2.75rem, 4.5rem))`, '2.75rem']
  return { gridTemplateColumns: columns.join(' ') }
}

const GRID_CLASS = 'grid items-center gap-x-1 px-1 min-[360px]:gap-x-1.5 min-[360px]:px-3'
const RPE_GRID_CLASS = 'grid items-center gap-x-1 px-1 min-[360px]:px-2'

function gridClass(showRpe: boolean): string {
  return showRpe ? RPE_GRID_CLASS : GRID_CLASS
}

interface SetTableHeaderProps {
  setType: SetType
  unit: WeightUnit
  showRpe?: boolean
}

const RPE_OPTIONS = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10]

export function SetTableHeader({ setType, unit, showRpe = false }: SetTableHeaderProps) {
  const fields = getSetFields(setType, unit)
  return (
    <div role="rowgroup">
      <div role="row" style={setGridStyle(fields, showRpe)} className={cn(gridClass(showRpe), 'pb-1 text-center text-xs font-medium uppercase text-muted-foreground', showRpe && 'max-[359px]:text-[0.625rem]')}>
        <span role="columnheader">{t('session.setTable.set')}</span>
        <span role="columnheader" className="truncate text-left">
          <abbr title={t('session.setTable.previous')} className="no-underline">{t('session.setTable.previousShort')}</abbr>
        </span>
        {fields.map((field) => (
          <span key={field.label} role="columnheader">{field.label}</span>
        ))}
        {showRpe && <span role="columnheader">{t('session.setTable.rpe')}</span>}
        <span role="columnheader"><span className="sr-only">{t('session.setTable.done')}</span></span>
      </div>
    </div>
  )
}

interface SetBadgeButtonProps {
  set: SetEntry
  setNumber: number
  badge: string
  describedBy?: string
  onOpen: () => void
}

/** The set number. Tap it for the set's type, order and removal. */
function SetBadgeButton({ set, setNumber, badge, describedBy, onOpen }: SetBadgeButtonProps) {
  const kind = getSetKind(set)
  return (
    <button
      type="button"
      aria-label={t('session.setRow.options', { number: setNumber })}
      aria-describedby={describedBy}
      aria-haspopup="dialog"
      onClick={onOpen}
      className="flex h-11 w-full items-center justify-center"
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex size-8 items-center justify-center rounded-lg bg-muted font-display font-bold tabular-nums max-[359px]:size-7',
          kind === 'warmup' && 'text-muted-foreground',
          (kind === 'drop' || kind === 'failure') && 'text-primary',
        )}
      >
        {badge}
      </span>
    </button>
  )
}

interface RpeSelectProps {
  set: SetEntry
  setNumber: number
  describedBy?: string
  onChange: (rpe: number | undefined) => void
}

function RpeSelect({ set, setNumber, describedBy, onChange }: RpeSelectProps) {
  return (
    <select
      aria-label={t('session.setRow.rpe', { number: setNumber })}
      aria-describedby={describedBy}
      value={set.rpe ?? ''}
      onChange={(event) => onChange(event.target.value === '' ? undefined : Number(event.target.value))}
      className={cn(
        'h-11 w-full min-w-0 appearance-none rounded-lg border text-center text-base tabular-nums',
        set.done ? 'border-transparent bg-transparent' : 'border-border bg-background',
      )}
    >
      <option value="">–</option>
      {RPE_OPTIONS.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  )
}

interface SetRowProps {
  set: SetEntry
  badge: string
  setType: SetType
  unit: WeightUnit
  previous?: SetEntry
  onSave: (patch: SetPatch) => void
  /** Ticks or unticks the set. Resolving to `false` means it was not saved, and the row goes back to the stored state. */
  onToggleDone: () => void | boolean | Promise<void | boolean>
  onMove: (direction: MoveDirection) => void
  onRemove: () => void
  onKindChange: (kind: SetKind) => void
  showRpe?: boolean
  onRpeChange?: (rpe: number | undefined) => void
  /** Id of the element naming the exercise, so screen readers can tell cards apart. */
  describedBy?: string
  /** Marks the set to do next: an accent edge and an accent tick, and the page scrolls to it. */
  isNext?: boolean
}

interface PreviousCellProps {
  text: string
  showRpe: boolean
}

const TIMES_PATTERN = / (?=× )/

/**
 * Last time's numbers. Distance and time go on a line each. With the RPE column the text shrinks on a small
 * phone, and "102.5 × 12" breaks before the × wherever it would not fit, so nothing is cut off.
 */
function PreviousCell({ text, showRpe }: PreviousCellProps) {
  const lines = text.split(PREVIOUS_PART_SEPARATOR)
  return (
    <div
      role="cell"
      className={cn(
        'min-w-0 text-sm tabular-nums text-muted-foreground',
        showRpe && 'text-[0.8125rem] max-[359px]:text-[0.6875rem] max-[359px]:leading-tight',
        lines.length > 1 && 'leading-tight',
      )}
    >
      {lines.map((line) =>
        showRpe ? (
          // Breaks before the × only when the line does not fit, at any width: a cut-off "102.5 × 1" would read as one rep.
          <span key={line} className="flex flex-wrap gap-x-1 leading-tight">
            {line.split(TIMES_PATTERN).map((piece) => (
              <span key={piece} className="whitespace-nowrap">{piece}</span>
            ))}
          </span>
        ) : (
          <span key={line} className="block whitespace-nowrap">{line}</span>
        ),
      )}
    </div>
  )
}

/**
 * The done state to draw. A tap shows at once, before the database has answered; after that the row follows
 * the stored value again. A write that fails puts the row back.
 */
function useOptimisticDone(storedDone: boolean, onToggleDone: SetRowProps['onToggleDone']) {
  const [pendingDone, setPendingDone] = useState<boolean>()
  const isDone = pendingDone ?? storedDone

  // The stored value has caught up with the tap: from here on the row follows it again.
  if (pendingDone !== undefined && pendingDone === storedDone) setPendingDone(undefined)

  function toggleDone() {
    setPendingDone(!isDone)
    void Promise.resolve(onToggleDone()).then(
      (isSaved) => {
        if (isSaved === false) setPendingDone(undefined)
      },
      () => setPendingDone(undefined),
    )
  }

  return { isDone, toggleDone }
}

/** One set: its number, last time's numbers, the fields to fill in and the tick. Swipe it left to remove it. */
export default function SetRow({
  set: storedSet,
  badge,
  setType,
  unit,
  previous,
  onSave,
  onToggleDone,
  onMove,
  onRemove,
  onKindChange,
  showRpe = false,
  onRpeChange,
  describedBy,
  isNext: isNextStored = false,
}: SetRowProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const { isDone, toggleDone } = useOptimisticDone(storedSet.done, onToggleDone)
  const set = isDone === storedSet.done ? storedSet : { ...storedSet, done: isDone }
  // A set ticked a moment ago is no longer the one to do next, even before the workout has caught up.
  const isNext = isNextStored && !isDone
  const setNumber = set.order + 1
  const fields = getSetFields(setType, unit)
  const kind = getSetKind(set)

  /** Enter or Done on the last field ticks the set, like the tick button. A set that is already done stays done. */
  function tickIfOpen() {
    if (!set.done) toggleDone()
  }

  return (
    <>
      <SwipeToDelete role="row" label={t('session.setRow.swipeRemove')} onDelete={onRemove}>
        <div
          role="presentation"
          data-next-set={isNext || undefined}
          style={setGridStyle(fields, showRpe)}
          className={cn(
            gridClass(showRpe),
            'scroll-mt-28 scroll-mb-40 py-1 transition-[background-color,box-shadow] duration-200',
            set.done && 'bg-[var(--gs-done-tint)]',
            isNext && 'shadow-[inset_3px_0_0_0_var(--primary)]',
          )}
        >
          <div role="cell">
            <SetBadgeButton set={set} setNumber={setNumber} badge={badge} describedBy={describedBy} onOpen={() => setIsSheetOpen(true)} />
          </div>
          <PreviousCell text={formatPrevious(previous, setType, unit)} showRpe={showRpe} />
          {fields.map((field, index) => (
            <div key={field.label} role="cell">
              <SetFieldInput
                field={field}
                set={set}
                setNumber={setNumber}
                isLast={index === fields.length - 1}
                describedBy={describedBy}
                onSave={onSave}
                onSubmitRow={tickIfOpen}
              />
            </div>
          ))}
          {showRpe && (
            <div role="cell">
              <RpeSelect set={set} setNumber={setNumber} describedBy={describedBy} onChange={(rpe) => onRpeChange?.(rpe)} />
            </div>
          )}
          <div role="cell">
            <button
              type="button"
              aria-label={t(set.done ? 'session.setRow.markNotDone' : 'session.setRow.markDone', { number: setNumber })}
              aria-pressed={set.done}
              aria-current={isNext ? 'step' : undefined}
              aria-describedby={describedBy}
              onClick={toggleDone}
              className={cn(
                'flex size-11 items-center justify-center rounded-xl border-2 transition-colors duration-150',
                set.done
                  ? 'border-primary bg-primary text-primary-foreground motion-safe:animate-[gs-check-pop_260ms_ease-out]'
                  : isNext
                    ? 'border-primary text-primary'
                    : 'border-border text-muted-foreground',
              )}
            >
              <Check aria-hidden="true" strokeWidth={3} className="size-5" />
            </button>
          </div>
        </div>
      </SwipeToDelete>
      {isSheetOpen && (
        <ActionSheet
          title={kind === 'warmup' ? setKindLabel(kind) : t('session.setRow.sheetTitle', { number: badge })}
          onClose={() => setIsSheetOpen(false)}
          groups={[
            SET_KINDS.map((option) => ({
              label: setKindLabel(option),
              isSelected: option === kind,
              onSelect: () => onKindChange(option),
            })),
            [
              { label: t('session.setRow.moveUp'), icon: <ArrowUp />, onSelect: () => onMove('up') },
              { label: t('session.setRow.moveDown'), icon: <ArrowDown />, onSelect: () => onMove('down') },
              { label: t('session.setRow.remove'), icon: <Trash2 />, isDestructive: true, onSelect: onRemove },
            ],
          ]}
        />
      )}
    </>
  )
}
