import { useMemo, useState } from 'react'
import { buildWeekRecap } from '@/profile/week-recap'
import { useXpData } from '@/xp/load-xp'
import type { MyWeek } from './week-board'

const MS_PER_MINUTE = 60_000

/** Your counted workouts and minutes this week, as the friends' board shows them. */
export function useMyWeek(): MyWeek | undefined {
  const [now] = useState(() => Date.now())
  const data = useXpData()
  return useMemo(() => {
    if (!data) return undefined
    const recap = buildWeekRecap(data.workouts, data.profile, now)
    return { workouts: recap.workouts, minutes: Math.round(recap.durationMs / MS_PER_MINUTE) }
  }, [data, now])
}
