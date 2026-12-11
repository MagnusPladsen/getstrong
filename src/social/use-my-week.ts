import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '@/db/db'
import { buildWeekRecap } from '@/profile/week-recap'
import { loadXpInput, useXpProfile } from '@/xp/load-xp'
import type { MyWeek } from './week-board'

/** Your counted workouts and minutes this week, as the friends' board shows them. */
export function useMyWeek(): MyWeek | undefined {
  const [now] = useState(() => Date.now())
  const profile = useXpProfile()
  return useLiveQuery(async () => {
    if (!profile) return undefined
    const recap = buildWeekRecap((await loadXpInput(db)).workouts, profile, now)
    return { workouts: recap.workouts, minutes: Math.round(recap.durationMs / 60_000) }
  }, [profile, now])
}
