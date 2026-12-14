import { useEffect, useMemo, type ReactNode } from 'react'
import RestTimerBanner, { RestFlash } from './RestTimerBanner'
import { unlockRestAudio } from './rest-alert'
import { RestTimerControlsContext, RestTimerStateContext } from './rest-timer-context'
import { useRestTimer } from './use-rest-timer'

interface RestTimerProviderProps {
  children: ReactNode
  /** False where another view shows the rest, like the minimized workout bar. */
  isBannerShown?: boolean
}

export default function RestTimerProvider({ children, isBannerShown = true }: RestTimerProviderProps) {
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
      <RestTimerStateContext.Provider value={state}>
        {children}
        {state && isBannerShown && <RestTimerBanner state={state} onAdjust={adjust} onSkip={skip} />}
        <RestFlash />
      </RestTimerStateContext.Provider>
    </RestTimerControlsContext.Provider>
  )
}
