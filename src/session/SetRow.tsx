import { Check } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { OverflowMenu } from '@/components/OverflowMenu'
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
  describedBy?: string
  onSave: (patch: SetPatch) => void
}

function blurOnEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === 'Enter') event.currentTarget.blur()
}

function SetFieldInput({ field, set, setNumber, describedBy, onSave }: SetFieldInputProps) {
  const storedText = field.format(set)
  const [draft, setDraft] = useDraft(storedText)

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
      inputMode={field.inputMode}
      aria-label={t('session.setRow.field', { number: setNumber, field: field.label })}
      aria-describedby={describedBy}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={handleBlur}
      onKeyDown={blurOnEnter}
      className="h-11 w-full min-w-0 rounded-md border border-border bg-background text-center tabular-nums"
    />
  )
}

interface SetTableHeaderProps {
  setType: SetType
  unit: WeightUnit
  showRpe?: boolean
}

const RPE_OPTIONS = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10]

export function SetTableHeader({ setType, unit, showRpe = false }: SetTableHeaderProps) {
  return (
    <thead className="text-xs uppercase text-muted-foreground">
      <tr>
        <th scope="col" className="w-10 py-1 font-medium">{t('session.setTable.set')}</th>
        <th scope="col" className="truncate px-1 py-1 text-left font-medium"><abbr title={t('session.setTable.previous')} className="no-underline">{t('session.setTable.previousShort')}</abbr></th>
        {getSetFields(setType, unit).map((field) => (
          <th key={field.label} scope="col" className={cn('px-1 py-1 font-medium', showRpe ? 'w-14' : 'w-14 min-[360px]:w-16')}>{field.label}</th>
        ))}
        {showRpe && <th scope="col" className="w-11 px-0.5 py-1 font-medium">{t('session.setTable.rpe')}</th>}
        <th scope="col" className="w-11 py-1 font-medium"><span className="sr-only">{t('session.setTable.done')}</span></th>
        <th scope="col" className="w-9 py-1 font-medium min-[360px]:w-11"><span className="sr-only">{t('session.setTable.options')}</span></th>
      </tr>
    </thead>
  )
}

interface SetKindSelectProps {
  set: SetEntry
  setNumber: number
  badge: string
  describedBy?: string
  onChange: (kind: SetKind) => void
}

function SetKindSelect({ set, setNumber, badge, describedBy, onChange }: SetKindSelectProps) {
  const kind = getSetKind(set)
  return (
    <label className="relative flex h-11 items-center justify-center">
      <span
        aria-hidden="true"
        className={cn(
          'flex size-8 items-center justify-center rounded-md font-medium tabular-nums',
          kind === 'warmup' && 'bg-muted text-muted-foreground',
          (kind === 'drop' || kind === 'failure') && 'text-primary',
        )}
      >
        {badge}
      </span>
      <select
        aria-label={t('session.setRow.type', { number: setNumber })}
        aria-describedby={describedBy}
        value={kind}
        onChange={(event) => onChange(event.target.value as SetKind)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {SET_KINDS.map((option) => (
          <option key={option} value={option}>
            {setKindLabel(option)}
          </option>
        ))}
      </select>
    </label>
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
      className="h-11 w-full min-w-0 appearance-none rounded-md border border-border bg-background text-center tabular-nums"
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
  const setNumber = set.order + 1
  return (
    <tr className={cn('transition-colors', set.done && 'bg-[var(--gs-done-tint)]')}>
      <td className="py-1">
        <SetKindSelect set={set} setNumber={setNumber} badge={badge} describedBy={describedBy} onChange={onKindChange} />
      </td>
      <td className="truncate px-1 py-1 text-sm text-muted-foreground">{formatPrevious(previous, setType, unit)}</td>
      {getSetFields(setType, unit).map((field) => (
        <td key={field.label} className="px-1 py-1">
          <SetFieldInput field={field} set={set} setNumber={setNumber} describedBy={describedBy} onSave={onSave} />
        </td>
      ))}
      {showRpe && (
        <td className="px-0.5 py-1">
          <RpeSelect set={set} setNumber={setNumber} describedBy={describedBy} onChange={(rpe) => onRpeChange?.(rpe)} />
        </td>
      )}
      <td className="py-1">
        <button
          type="button"
          aria-label={t(set.done ? 'session.setRow.markNotDone' : 'session.setRow.markDone', { number: setNumber })}
          aria-pressed={set.done}
          aria-describedby={describedBy}
          onClick={onToggleDone}
          className={cn(
            'flex size-11 items-center justify-center rounded-lg border border-border',
            set.done && 'border-primary bg-primary text-primary-foreground',
          )}
        >
          <Check aria-hidden="true" className="size-5" />
        </button>
      </td>
      <td className="py-1">
        <OverflowMenu
          label={t('session.setRow.options', { number: setNumber })}
          items={[
            { label: t('session.setRow.moveUp'), onSelect: () => onMove('up') },
            { label: t('session.setRow.moveDown'), onSelect: () => onMove('down') },
            { label: t('session.setRow.remove'), onSelect: onRemove },
          ]}
        />
      </td>
    </tr>
  )
}
