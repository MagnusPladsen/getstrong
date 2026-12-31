import { useEffect, useState } from 'react'
import { REST_FINISHED_EVENT } from '@/rest-timer/rest-alert'
import type { RestTimerState } from '@/rest-timer/rest-timer'

/** Pages keep this much room at the bottom for the minimised workout bar. */
export const BAR_HEIGHT_VARIABLE = '--gs-workout-bar-height'

interface DueSet {
  sessionId: string
  since: number
}

/** True from the moment this workout's rest runs out until you open it or start a new rest. */
export function useIsNextSetDue(pathname: string, sessionId: string | undefined, rest: RestTimerState | undefined): boolean {
  const [due, setDue] = useState<DueSet>()
  useEffect(() => {
    if (!sessionId) return
    const markDue = () => setDue({ sessionId, since: Date.now() })
    window.addEventListener(REST_FINISHED_EVENT, markDue)
    return () => window.removeEventListener(REST_FINISHED_EVENT, markDue)
  }, [sessionId])
  const isAnswered = pathname === '/workout' || due?.sessionId !== sessionId || (rest !== undefined && due !== undefined && rest.startedAt > due.since)
  if (due !== undefined && isAnswered) setDue(undefined)
  return due !== undefined && !isAnswered && !rest
}
