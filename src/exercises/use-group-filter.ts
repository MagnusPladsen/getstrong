import { useState } from 'react'
import type { Muscle, MuscleGroup } from '@/db/types'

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
