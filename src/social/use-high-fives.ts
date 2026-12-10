import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/sync/use-auth'
import { isHighFived, type HighFive, type HighFiveTarget } from './high-fives'
import { listHighFives, setHighFive } from './social-api'

export type HighFivesState = { status: 'loading' } | { status: 'unavailable' } | { status: 'ready'; highFives: HighFive[] }

function withToggled(highFives: HighFive[], friendId: string, target: HighFiveTarget, isGiving: boolean): HighFive[] {
  const others = highFives.filter((item) => !(item.isMine && item.friendId === friendId && item.kind === target.kind && item.at === target.at))
  return isGiving ? [{ ...target, friendId, isMine: true, username: '', createdAt: Date.now() }, ...others] : others
}

/** High-fives you gave and got; toggling updates at once and rolls back if the server refuses. */
export function useHighFives(): { state: HighFivesState; toggle: (friendId: string, target: HighFiveTarget) => void } {
  const auth = useAuth()
  const isSignedIn = auth.status === 'signedIn'
  const [state, setState] = useState<HighFivesState>({ status: 'loading' })

  useEffect(() => {
    if (!isSignedIn) return
    let isActive = true
    listHighFives().then(
      (highFives) => isActive && setState({ status: 'ready', highFives }),
      () => isActive && setState({ status: 'unavailable' }),
    )
    return () => {
      isActive = false
    }
  }, [isSignedIn])

  const toggle = useCallback((friendId: string, target: HighFiveTarget) => {
    setState((current) => {
      if (current.status !== 'ready') return current
      const isGiving = !isHighFived(current.highFives, friendId, target)
      setHighFive(friendId, target, isGiving).catch(() =>
        setState((latest) => (latest.status === 'ready' ? { status: 'ready', highFives: withToggled(latest.highFives, friendId, target, !isGiving) } : latest)),
      )
      return { status: 'ready', highFives: withToggled(current.highFives, friendId, target, isGiving) }
    })
  }, [])

  return { state: isSignedIn ? state : { status: 'unavailable' }, toggle }
}
