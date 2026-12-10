import { useEffect, useSyncExternalStore } from 'react'
import { useAuth } from '@/sync/use-auth'
import { listFriends, type Friend } from './social-api'

const REFRESH_INTERVAL_MS = 30_000

let incomingCount = 0
let lastRefreshAt = Number.NEGATIVE_INFINITY
const listeners = new Set<() => void>()

export function countIncomingRequests(friends: Friend[]): number {
  return friends.filter((friend) => friend.status === 'pending' && friend.isIncoming).length
}

export function formatRequestCount(count: number): string {
  return `${count} friend request${count === 1 ? '' : 's'}`
}

export function getIncomingRequestCount(): number {
  return incomingCount
}

export function setIncomingRequestCount(count: number): void {
  lastRefreshAt = Date.now()
  if (count === incomingCount) return
  incomingCount = count
  listeners.forEach((listener) => listener())
}

export function subscribeIncomingRequests(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function refreshIfStale(): void {
  if (Date.now() - lastRefreshAt < REFRESH_INTERVAL_MS) return
  lastRefreshAt = Date.now()
  listFriends().then((friends) => setIncomingRequestCount(countIncomingRequests(friends)), () => undefined)
}

/** Friend requests waiting for the signed-in person; refreshed on open and when the app comes back to the front. */
export function useIncomingRequestCount(): number {
  const isSignedIn = useAuth().status === 'signedIn'
  const count = useSyncExternalStore(subscribeIncomingRequests, getIncomingRequestCount)

  useEffect(() => {
    if (!isSignedIn) return
    refreshIfStale()
    const handleVisible = () => document.visibilityState === 'visible' && refreshIfStale()
    document.addEventListener('visibilitychange', handleVisible)
    return () => document.removeEventListener('visibilitychange', handleVisible)
  }, [isSignedIn])

  return isSignedIn ? count : 0
}
