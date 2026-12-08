import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useMemo } from 'react'
import { db } from '@/db/db'
import { getSetting, setSetting } from '@/settings/settings-repo'
import { playRestAlert } from './rest-alert'
import { adjustRest, isFinished, startRest, type RestTimerState } from './rest-timer'

const ACTIVE_REST_KEY = 'activeRest'
const DEFAULT_REST_KEY = 'restDefaultSec'
const FALLBACK_REST_SEC = 90

export interface RestTimerControls {
  start: (durationSec?: number) => void
  adjust: (deltaSec: number) => void
  skip: () => void
}

function readActiveRest() {
  return getSetting<RestTimerState | null>(db, ACTIVE_REST_KEY, null)
}

function clearActiveRest() {
  return setSetting(db, ACTIVE_REST_KEY, null)
}

export function claimRestFinish(endsAt: number): Promise<boolean> {
  return db.transaction('rw', db.settings, async () => {
    const current = await readActiveRest()
    if (current?.endsAt !== endsAt) return false
    await clearActiveRest()
    return true
  })
}

async function finishRest(endsAt: number) {
  if (await claimRestFinish(endsAt)) playRestAlert()
}

function startDefaultRest(durationSec?: number) {
  return db.transaction('rw', db.sessions, db.settings, async () => {
    const hasActiveWorkout = (await db.sessions.filter((session) => session.endedAt === undefined).count()) > 0
    if (!hasActiveWorkout) return
    const seconds = durationSec ?? (await getSetting<number>(db, DEFAULT_REST_KEY, FALLBACK_REST_SEC))
    await setSetting(db, ACTIVE_REST_KEY, startRest(seconds, Date.now()))
  })
}

async function adjustActiveRest(deltaSec: number) {
  const current = await readActiveRest()
  if (current) await setSetting(db, ACTIVE_REST_KEY, adjustRest(current, deltaSec))
}

export function useRestTimer(): { state?: RestTimerState } & RestTimerControls {
  const state = useLiveQuery(readActiveRest, []) ?? undefined

  useEffect(() => {
    if (!state) return
    if (isFinished(state, Date.now())) {
      void clearActiveRest()
      return
    }
    const timeoutId = setTimeout(() => void finishRest(state.endsAt), state.endsAt - Date.now())
    return () => clearTimeout(timeoutId)
  }, [state])

  const start = useCallback((durationSec?: number) => void startDefaultRest(durationSec), [])
  const adjust = useCallback((deltaSec: number) => void adjustActiveRest(deltaSec), [])
  const skip = useCallback(() => void clearActiveRest(), [])
  const controls = useMemo(() => ({ start, adjust, skip }), [start, adjust, skip])

  return { state, ...controls }
}
