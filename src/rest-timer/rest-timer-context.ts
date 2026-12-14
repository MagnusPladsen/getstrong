import { createContext, useContext } from 'react'
import type { RestTimerState } from './rest-timer'
import type { RestTimerControls } from './use-rest-timer'

export const RestTimerControlsContext = createContext<RestTimerControls | undefined>(undefined)
export const RestTimerStateContext = createContext<RestTimerState | undefined>(undefined)

/** The running rest, if any. */
export function useRestTimerState(): RestTimerState | undefined {
  return useContext(RestTimerStateContext)
}

export function useRestTimerControls(): RestTimerControls {
  const controls = useContext(RestTimerControlsContext)
  if (!controls) throw new Error('useRestTimerControls must be used inside RestTimerProvider')
  return controls
}
