import { createContext, useContext } from 'react'
import type { RestTimerControls } from './use-rest-timer'

export const RestTimerControlsContext = createContext<RestTimerControls | undefined>(undefined)

export function useRestTimerControls(): RestTimerControls {
  const controls = useContext(RestTimerControlsContext)
  if (!controls) throw new Error('useRestTimerControls must be used inside RestTimerProvider')
  return controls
}
