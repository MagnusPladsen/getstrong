import { Hand } from 'lucide-react'
import { useState } from 'react'
import { formatSessionDay } from '@/history/format-session'
import { describeReceivedHighFive, receivedHighFives } from './high-fives'
import { useHighFives } from './use-high-fives'
import { t } from '@/i18n/translate'

const SHOWN_COUNT = 3

/** High-fives friends gave you in the last week. Renders nothing when there are none. */
export function ReceivedHighFives() {
  const state = useHighFives()
  const [now] = useState(() => Date.now())
  if (state.status !== 'ready') return null
  const received = receivedHighFives(state.highFives, now)
  if (received.length === 0) return null

  return (
    <ul aria-label={t('social.highFive.receivedList')} className="flex flex-col gap-1 rounded-xl bg-card px-4 py-2">
      {received.slice(0, SHOWN_COUNT).map((highFive) => (
        <li key={`${highFive.friendId}-${highFive.kind}-${highFive.at}`} className="flex min-h-11 items-center gap-3">
          <Hand aria-hidden="true" className="size-5 shrink-0 text-primary" />
          <span className="flex-1 text-sm font-medium">{describeReceivedHighFive(highFive)}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{formatSessionDay(highFive.createdAt)}</span>
        </li>
      ))}
      {received.length > SHOWN_COUNT && (
        <li className="pb-1 text-xs text-muted-foreground">{t('social.highFive.moreThisWeek', { count: received.length - SHOWN_COUNT })}</li>
      )}
    </ul>
  )
}
