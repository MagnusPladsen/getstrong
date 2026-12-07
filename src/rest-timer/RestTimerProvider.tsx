import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import RestTimerBanner, { RestFlash } from './RestTimerBanner'
import { unlockRestAudio } from './rest-alert'
import { useRestTimer, type RestTimerControls } from './use-rest-timer'

const RestTimerControlsContext = createContext<RestTimerControls | undefined>(undefined)

export function useRestTimerControls(): RestTimerControls {
  const controls = useContext(RestTimerControlsContext)
  if (!controls) throw new Error('useRestTimerControls must be used inside RestTimerProvider')
  return controls
}

export default function RestTimerProvider({ children }: { children: ReactNode }) {
  const { state, start, adjust, skip } = useRestTimer()
  const controls = useMemo(() => ({ start, adjust, skip }), [start, adjust, skip])

  useEffect(() => {
    window.addEventListener('click', unlockRestAudio)
    window.addEventListener('touchend', unlockRestAudio)
    return () => {
      window.removeEventListener('click', unlockRestAudio)
      window.removeEventListener('touchend', unlockRestAudio)
    }
  }, [])

  return (
    <RestTimerControlsContext.Provider value={controls}>
      {children}
      {state && <RestTimerBanner state={state} onAdjust={adjust} onSkip={skip} />}
      <RestFlash />
    </RestTimerControlsContext.Provider>
  )
}
