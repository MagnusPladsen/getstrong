import { useEffect, useMemo, useState } from 'react'
import { useWeightUnit } from '@/lib/use-weight-unit'
import { buildWeekRecap } from '@/profile/week-recap'
import { WeekRecapCard } from '@/profile/WeekRecapCard'
import { useHighFives } from '@/social/use-high-fives'
import { t } from '@/i18n/translate'
import { useXpData } from '@/xp/load-xp'
import { isRecapExpected, saveRecapShown } from './home-snapshot'
import { countLastWeekHighFives, formatHighFiveNote, isLastWeekRecapDay, lastWeekMoment } from './last-week'

function RecapPlaceholder() {
  return (
    <div aria-hidden="true" data-recap-card="placeholder" className="flex items-center gap-3 rounded-2xl bg-card p-4">
      <span className="size-11 shrink-0 rounded-full bg-secondary" />
      <span className="flex flex-1 flex-col">
        <span className="font-semibold">{t('profile.recap.lastTitle')}</span>
        <span className="invisible text-sm">&nbsp;</span>
      </span>
    </div>
  )
}

/** Early in the week, a look back at last week's training and the high-fives it earned. */
export function LastWeekCard() {
  const [now] = useState(() => Date.now())
  const isRecapDay = isLastWeekRecapDay(now)
  const data = useXpData()
  const unit = useWeightUnit()
  const highFives = useHighFives()
  const recap = useMemo(() => (isRecapDay && data ? buildWeekRecap(data.workouts, data.profile, lastWeekMoment(now)) : undefined), [isRecapDay, data, now])
  const [isExpected] = useState(() => isRecapExpected(now))
  const isShown = recap !== undefined && recap.workouts > 0
  useEffect(() => {
    if (data) saveRecapShown(isShown, now)
  }, [data, isShown, now])
  // Until the workouts are read, a card that showed last time keeps its room, so the tips below do not jump.
  if (!data && isExpected) return <RecapPlaceholder />
  if (!recap) return null
  const note = highFives.status === 'ready' ? formatHighFiveNote(countLastWeekHighFives(highFives.highFives, now)) : undefined
  return <WeekRecapCard recap={recap} unit={unit} week="last" note={note} />
}
