import { useLayoutEffect, useRef } from 'react'
import { MUSCLE_GROUPS } from '@/db/types'
import { formatMuscleLabel, formatSubgroupLabel, MUSCLE_SUBGROUPS } from './muscles'
import type { GroupFilter } from './use-group-filter'
import { t } from '@/i18n/translate'

const CHIP_BASE = 'min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium'
const CHIP_ACTIVE = 'border-primary bg-primary text-primary-foreground'
const CHIP_IDLE = 'border-border bg-card text-foreground'
const SUBCHIP_BASE = 'min-h-11 shrink-0 rounded-full border px-3 text-xs font-medium'
/** Body-colour text on the tint: accent text on its own tint drops under 4.5:1 on the light themes. */
const SUBCHIP_ACTIVE = 'border-primary bg-primary/15 font-semibold text-foreground'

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

function SubgroupChips({ filter }: { filter: GroupFilter }) {
  const subgroups = filter.group ? MUSCLE_SUBGROUPS[filter.group] : undefined
  if (!filter.group || !subgroups) return null
  return (
    <div role="group" aria-label={t('exercises.chips.groupMuscles', { group: formatMuscleLabel(filter.group) })} className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
      <GroupChip
        isSubgroup
        label={t('exercises.chips.allInGroup', { group: formatMuscleLabel(filter.group).toLowerCase() })}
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

const CHIP_EDGE_GAP_PX = 16

/**
 * Brings the chip that is selected when the row first shows into view, without animation and without
 * moving the page: a group picked for you (when replacing an exercise) may sit past the right edge.
 */
function useSelectedChipInView() {
  const rowRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const row = rowRef.current
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!row || !chip) return
    const chipLeft = chip.offsetLeft - row.offsetLeft
    const isInView = chipLeft >= row.scrollLeft && chipLeft + chip.offsetWidth <= row.scrollLeft + row.clientWidth
    if (!isInView) row.scrollLeft = Math.max(0, chipLeft - CHIP_EDGE_GAP_PX)
  }, [])
  return rowRef
}

export default function GroupChips({ filter }: { filter: GroupFilter }) {
  const { group: selected, selectGroup: onSelect } = filter
  const rowRef = useSelectedChipInView()
  return (
    <div className="flex flex-col gap-1">
      <div ref={rowRef} className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
        <GroupChip label={t('exercises.chips.all')} isSelected={selected === undefined} onSelect={() => onSelect(undefined)} />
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
