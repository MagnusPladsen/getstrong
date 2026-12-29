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
import { formatPrevious } from './prefill'
import { getSetKind, setKindLabel } from './set-kind'

type SetPatch = Partial<SetValues>
export type MoveDirection = 'up' | 'down'

interface FieldDefinition {
  label: string
  inputMode: 'decimal' | 'numeric'
  format: (set: SetEntry) => string
  parse: (raw: string) => SetPatch | undefined
  clear: SetPatch
}

const METRES_PER_KM = 1000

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
}

/** Enter moves to the next field in the row, and closes the keyboard after the last one. */
function advanceOnEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== 'Enter') return
  const fields = [...(event.currentTarget.closest('[role="row"]')?.querySelectorAll<HTMLInputElement>('input[data-set-field]') ?? [])]
  const next = fields[fields.indexOf(event.currentTarget) + 1]
  if (next) next.focus()
  else event.currentTarget.blur()
}

function SetFieldInput({ field, set, setNumber, isLast, describedBy, onSave }: SetFieldInputProps) {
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
      onChange={(event) => setDraft(event.target.value)}
      onBlur={handleBlur}
      onKeyDown={advanceOnEnter}
      className={cn(
        'h-11 w-full min-w-0 rounded-lg border text-center text-base font-semibold tabular-nums outline-none transition-colors duration-150 focus:border-primary focus:bg-background focus:text-foreground',
        set.done ? 'border-transparent bg-transparent' : 'border-border bg-background',
        isSuggested && 'font-medium text-muted-foreground',
      )}
    />
  )
}

/**
 * Column widths shared by the header and every row, so they line up without a real table.
 * With the RPE column the smallest sizes are tighter, so five controls still fit a 320px phone.
 */
function setGridStyle(fieldCount: number, showRpe: boolean): CSSProperties {
  const columns = showRpe
    ? ['2.25rem', 'minmax(2rem, 1fr)', `repeat(${fieldCount}, minmax(2.75rem, 4.5rem))`, '2.5rem', '2.75rem']
    : ['2.5rem', 'minmax(3.25rem, 1fr)', `repeat(${fieldCount}, minmax(3rem, 4.5rem))`, '2.75rem']
  return { gridTemplateColumns: columns.join(' ') }
}

const GRID_CLASS = 'grid items-center gap-x-1 px-3 min-[360px]:gap-x-1.5'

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
      <div role="row" style={setGridStyle(fields.length, showRpe)} className={cn(GRID_CLASS, 'pb-1 text-center text-xs font-medium uppercase text-muted-foreground')}>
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
          'flex size-8 items-center justify-center rounded-lg bg-muted font-display font-bold tabular-nums',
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
  onToggleDone: () => void
  onMove: (direction: MoveDirection) => void
  onRemove: () => void
  onKindChange: (kind: SetKind) => void
  showRpe?: boolean
  onRpeChange?: (rpe: number | undefined) => void
  /** Id of the element naming the exercise, so screen readers can tell cards apart. */
  describedBy?: string
}

/** One set: its number, last time's numbers, the fields to fill in and the tick. Swipe it left to remove it. */
export default function SetRow({
  set,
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
}: SetRowProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const setNumber = set.order + 1
  const fields = getSetFields(setType, unit)
  const kind = getSetKind(set)
  return (
    <>
      <SwipeToDelete role="row" label={t('session.setRow.swipeRemove')} onDelete={onRemove}>
        <div
          role="presentation"
          style={setGridStyle(fields.length, showRpe)}
          className={cn(GRID_CLASS, 'py-1 transition-colors duration-200', set.done && 'bg-[var(--gs-done-tint)]')}
        >
          <div role="cell">
            <SetBadgeButton set={set} setNumber={setNumber} badge={badge} describedBy={describedBy} onOpen={() => setIsSheetOpen(true)} />
          </div>
          <div role="cell" className="truncate text-sm tabular-nums text-muted-foreground">{formatPrevious(previous, setType, unit)}</div>
          {fields.map((field, index) => (
            <div key={field.label} role="cell">
              <SetFieldInput field={field} set={set} setNumber={setNumber} isLast={index === fields.length - 1} describedBy={describedBy} onSave={onSave} />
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
              aria-describedby={describedBy}
              onClick={onToggleDone}
              className={cn(
                'flex size-11 items-center justify-center rounded-xl border-2 transition-colors duration-150',
                set.done
                  ? 'border-primary bg-primary text-primary-foreground motion-safe:animate-[gs-check-pop_260ms_ease-out]'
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
