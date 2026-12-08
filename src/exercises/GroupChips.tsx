import { MUSCLE_GROUPS, type MuscleGroup } from '@/db/types'
import { formatMuscleLabel } from './muscles'

const CHIP_BASE = 'min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium'
const CHIP_ACTIVE = 'border-primary bg-primary text-primary-foreground'
const CHIP_IDLE = 'border-border bg-card text-foreground'

interface GroupChipProps {
  label: string
  isSelected: boolean
  onSelect: () => void
}

function GroupChip({ label, isSelected, onSelect }: GroupChipProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      className={`${CHIP_BASE} ${isSelected ? CHIP_ACTIVE : CHIP_IDLE}`}
    >
      {label}
    </button>
  )
}

interface GroupChipsProps {
  selected: MuscleGroup | undefined
  onSelect: (group: MuscleGroup | undefined) => void
}

export default function GroupChips({ selected, onSelect }: GroupChipsProps) {
  return (
    <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
      <GroupChip label="All" isSelected={selected === undefined} onSelect={() => onSelect(undefined)} />
      {MUSCLE_GROUPS.map((muscleGroup) => (
        <GroupChip
          key={muscleGroup}
          label={formatMuscleLabel(muscleGroup)}
          isSelected={selected === muscleGroup}
          onSelect={() => onSelect(muscleGroup)}
        />
      ))}
    </div>
  )
}
