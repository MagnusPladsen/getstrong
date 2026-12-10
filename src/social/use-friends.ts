import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/sync/use-auth'
import { countIncomingRequests, setIncomingRequestCount } from './incoming-requests'
import { listFriends, type Friend } from './social-api'

export type FriendsState =
  | { status: 'signedOut' }
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; friends: Friend[] }

/** The signed-in person's friends and requests, with a way to reload after a change. */
export function useFriends(): { state: FriendsState; reload: () => void } {
  const auth = useAuth()
  const isSignedIn = auth.status === 'signedIn'
  const [state, setState] = useState<FriendsState>({ status: 'loading' })

  const reload = useCallback(() => {
    if (!isSignedIn) return
    listFriends().then(
      (friends) => {
        setIncomingRequestCount(countIncomingRequests(friends))
        setState({ status: 'ready', friends })
      },
      () => setState({ status: 'failed' }),
    )
  }, [isSignedIn])

  useEffect(reload, [reload])

  if (auth.status === 'signedOut' || auth.status === 'unavailable') return { state: { status: 'signedOut' }, reload }
  return { state, reload }
}
