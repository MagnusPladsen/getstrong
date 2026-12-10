import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { buildWeekRecap } from '@/profile/week-recap'
import { WeekRecapCard } from '@/profile/WeekRecapCard'
import { getSetting } from '@/settings/settings-repo'
import { useHighFives } from '@/social/use-high-fives'
import { loadXpInput, useXpProfile } from '@/xp/load-xp'
import { countLastWeekHighFives, formatHighFiveNote, isLastWeekRecapDay, lastWeekMoment } from './last-week'

/** Early in the week, a look back at last week's training and the high-fives it earned. */
export function LastWeekCard() {
  const [now] = useState(() => Date.now())
  const isRecapDay = isLastWeekRecapDay(now)
  const profile = useXpProfile()
  const unit = useLiveQuery(() => getSetting<WeightUnit>(db, 'unit', 'kg'), [])
  const highFives = useHighFives()
  const recap = useLiveQuery(async () => {
    if (!isRecapDay || !profile) return undefined
    const moment = lastWeekMoment(now)
    return buildWeekRecap((await loadXpInput(db, moment)).workouts, profile, moment)
  }, [isRecapDay, profile, now])
  if (!recap || !unit) return null
  const note = highFives.status === 'ready' ? formatHighFiveNote(countLastWeekHighFives(highFives.highFives, now)) : undefined
  return <WeekRecapCard recap={recap} unit={unit} week="last" note={note} />
}
