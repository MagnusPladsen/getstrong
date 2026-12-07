import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useRef, useState } from 'react'
import { db } from '@/db/db'
import { getSetting, setSetting } from '@/settings/settings-repo'
import { playRestAlert } from './rest-alert'
import { adjustRest, isFinished, startRest, type RestTimerState } from './rest-timer'

const ACTIVE_REST_KEY = 'activeRest'
const DEFAULT_REST_KEY = 'restDefaultSec'
const FALLBACK_REST_SEC = 90
const TICK_INTERVAL_MS = 250

interface RestTimer {
  state?: RestTimerState
  now: number
  start: (durationSec?: number) => void
  adjust: (deltaSec: number) => void
  skip: () => void
}

function clearActiveRest() {
  return setSetting(db, ACTIVE_REST_KEY, null)
}

export function useRestTimer(): RestTimer {
  const state = useLiveQuery(() => getSetting<RestTimerState | null>(db, ACTIVE_REST_KEY, null), []) ?? undefined
  const [now, setNow] = useState(() => Date.now())
  const alertedEndsAt = useRef<number>()

  useEffect(() => {
    if (!state) return
    if (isFinished(state, Date.now())) {
      void clearActiveRest()
      return
    }
    const intervalId = setInterval(() => {
      const tickTime = Date.now()
      setNow(tickTime)
      if (!isFinished(state, tickTime)) return
      clearInterval(intervalId)
      if (alertedEndsAt.current === state.endsAt) return
      alertedEndsAt.current = state.endsAt
      playRestAlert()
      void clearActiveRest()
    }, TICK_INTERVAL_MS)
    return () => clearInterval(intervalId)
  }, [state])

  const start = useCallback((durationSec?: number) => {
    void (async () => {
      const seconds = durationSec ?? (await getSetting<number>(db, DEFAULT_REST_KEY, FALLBACK_REST_SEC))
      const startedAt = Date.now()
      setNow(startedAt)
      await setSetting(db, ACTIVE_REST_KEY, startRest(seconds, startedAt))
    })()
  }, [])

  const adjust = useCallback((deltaSec: number) => {
    if (state) void setSetting(db, ACTIVE_REST_KEY, adjustRest(state, deltaSec))
  }, [state])

  const skip = useCallback(() => void clearActiveRest(), [])

  return { state, now, start, adjust, skip }
}
