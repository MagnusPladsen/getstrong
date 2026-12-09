import { useState } from 'react'
import { MUSCLE_GROUPS, type Muscle, type MuscleGroup } from '@/db/types'
import { formatMuscleLabel, formatSubgroupLabel, MUSCLE_SUBGROUPS } from './muscles'

const CHIP_BASE = 'min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium'
const CHIP_ACTIVE = 'border-primary bg-primary text-primary-foreground'
const CHIP_IDLE = 'border-border bg-card text-foreground'
const SUBCHIP_BASE = 'min-h-11 shrink-0 rounded-full border px-3 text-xs font-medium'
const SUBCHIP_ACTIVE = 'border-primary bg-primary/15 text-primary'

interface GroupChipProps {
  label: string
  isSelected: boolean
  onSelect: () => void
}

function GroupChip({ label, isSelected, onSelect, isSubgroup = false }: GroupChipProps & { isSubgroup?: boolean }) {
  const base = isSubgroup ? SUBCHIP_BASE : CHIP_BASE
  const active = isSubgroup ? SUBCHIP_ACTIVE : CHIP_ACTIVE
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      className={`${base} ${isSelected ? active : CHIP_IDLE}`}
    >
      {label}
    </button>
  )
}

export interface GroupFilter {
  group: MuscleGroup | undefined
  muscle: Muscle | undefined
  selectGroup: (group: MuscleGroup | undefined) => void
  selectMuscle: (muscle: Muscle | undefined) => void
}

/** Group and subgroup (muscle) filter state; picking a group clears the muscle. */
export function useGroupFilter(initialGroup?: MuscleGroup): GroupFilter {
  const [group, setGroup] = useState<MuscleGroup | undefined>(initialGroup)
  const [muscle, setMuscle] = useState<Muscle | undefined>()
  return {
    group,
    muscle,
    selectGroup: (next) => {
      setGroup(next)
      setMuscle(undefined)
    },
    selectMuscle: setMuscle,
  }
}

function SubgroupChips({ filter }: { filter: GroupFilter }) {
  const subgroups = filter.group ? MUSCLE_SUBGROUPS[filter.group] : undefined
  if (!filter.group || !subgroups) return null
  return (
    <div role="group" aria-label={`${formatMuscleLabel(filter.group)} muscles`} className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
      <GroupChip
        isSubgroup
        label={`All ${formatMuscleLabel(filter.group).toLowerCase()}`}
        isSelected={filter.muscle === undefined}
        onSelect={() => filter.selectMuscle(undefined)}
      />
      {subgroups.map((muscle) => (
        <GroupChip
          key={muscle}
          isSubgroup
          label={formatSubgroupLabel(muscle)}
          isSelected={filter.muscle === muscle}
          onSelect={() => filter.selectMuscle(muscle)}
        />
      ))}
    </div>
  )
}

export default function GroupChips({ filter }: { filter: GroupFilter }) {
  const { group: selected, selectGroup: onSelect } = filter
  return (
    <div className="flex flex-col gap-1">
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
      <SubgroupChips filter={filter} />
    </div>
  )
}
