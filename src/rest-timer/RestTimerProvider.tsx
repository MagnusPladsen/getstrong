import { useEffect, useMemo, type ReactNode } from 'react'
import RestTimerBanner, { RestFlash } from './RestTimerBanner'
import { unlockRestAudio } from './rest-alert'
import { RestTimerControlsContext, RestTimerStateContext } from './rest-timer-context'
import { useRestTimer } from './use-rest-timer'

interface RestTimerProviderProps {
  children: ReactNode
  /** False where another view shows the rest, like the minimized workout bar. */
  isBannerShown?: boolean
  /** True while a workout is open. Only then do taps get the rest sound ready, so other screens' taps stay free of it. */
  isWorkoutOpen?: boolean
}

export default function RestTimerProvider({ children, isBannerShown = true, isWorkoutOpen = false }: RestTimerProviderProps) {
  const { state, start, adjust, skip } = useRestTimer()
  const controls = useMemo(() => ({ start, adjust, skip }), [start, adjust, skip])

  // Phones only let a page make sound after a tap has started it, and building the sound output is slow enough
  // to feel on the tap that does it. So it waits until a rest can actually end: a workout is open or a rest runs.
  const isSoundNeeded = isWorkoutOpen || state !== undefined
  useEffect(() => {
    if (!isSoundNeeded) return
    window.addEventListener('click', unlockRestAudio)
    window.addEventListener('touchend', unlockRestAudio)
    return () => {
      window.removeEventListener('click', unlockRestAudio)
      window.removeEventListener('touchend', unlockRestAudio)
    }
  }, [isSoundNeeded])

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
