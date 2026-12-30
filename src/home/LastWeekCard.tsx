import { useMemo, useState } from 'react'
import { useWeightUnit } from '@/lib/use-weight-unit'
import { buildWeekRecap } from '@/profile/week-recap'
import { WeekRecapCard } from '@/profile/WeekRecapCard'
import { useHighFives } from '@/social/use-high-fives'
import { useXpData } from '@/xp/load-xp'
import { countLastWeekHighFives, formatHighFiveNote, isLastWeekRecapDay, lastWeekMoment } from './last-week'

/** Early in the week, a look back at last week's training and the high-fives it earned. */
export function LastWeekCard() {
  const [now] = useState(() => Date.now())
  const isRecapDay = isLastWeekRecapDay(now)
  const data = useXpData()
  const unit = useWeightUnit()
  const highFives = useHighFives()
  const recap = useMemo(() => (isRecapDay && data ? buildWeekRecap(data.workouts, data.profile, lastWeekMoment(now)) : undefined), [isRecapDay, data, now])
  if (!recap) return null
  const note = highFives.status === 'ready' ? formatHighFiveNote(countLastWeekHighFives(highFives.highFives, now)) : undefined
  return <WeekRecapCard recap={recap} unit={unit} week="last" note={note} />
}
