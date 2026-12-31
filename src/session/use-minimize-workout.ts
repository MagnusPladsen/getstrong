import { useLocation, useNavigate } from 'react-router'

/**
 * Leaves the open workout for the page under it: one step back in history, so the phone's back button and
 * the arrow do the same. When the workout is the first page of this launch there is nothing to go back to, so Home it is.
 */
export function useMinimizeWorkout(): () => void {
  const navigate = useNavigate()
  const location = useLocation()
  return () => {
    const isFirstPage = isFirstPageOfLaunch(location)
    if (isFirstPage) void navigate('/', { replace: true })
    else void navigate(-1)
  }
}

/** True when nothing of this app is behind the page in history: a launch, a reload, or the jump Home makes into an open workout. */
export function isFirstPageOfLaunch(location: { key: string; state: unknown }): boolean {
  return location.key === 'default' || (location.state as { isResumedOnLaunch?: boolean } | null)?.isResumedOnLaunch === true
}
