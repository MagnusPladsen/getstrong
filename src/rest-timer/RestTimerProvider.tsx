import { useEffect, useMemo, type ReactNode } from 'react'
import RestTimerBanner, { RestFlash } from './RestTimerBanner'
import { unlockRestAudio } from './rest-alert'
import { RestTimerControlsContext } from './rest-timer-context'
import { useRestTimer } from './use-rest-timer'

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
