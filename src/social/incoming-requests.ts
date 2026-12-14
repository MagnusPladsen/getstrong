import { useEffect, useSyncExternalStore } from 'react'
import { useAuth } from '@/sync/use-auth'
import { listFriends, type Friend } from './social-api'
import { t } from '@/i18n/translate'

const REFRESH_INTERVAL_MS = 30_000

let incomingCount = 0
let lastRefreshAt = Number.NEGATIVE_INFINITY
/** Whose count the store holds, so another account on this device starts from zero. */
let ownerId: string | undefined
const listeners = new Set<() => void>()

export function countIncomingRequests(friends: Friend[]): number {
  return friends.filter((friend) => friend.status === 'pending' && friend.isIncoming).length
}

export function formatRequestCount(count: number): string {
  return t('social.requests.count', { count })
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

function refreshIfStale(userId: string): void {
  if (ownerId !== userId) {
    ownerId = userId
    setIncomingRequestCount(0)
    lastRefreshAt = Number.NEGATIVE_INFINITY
  }
  if (Date.now() - lastRefreshAt < REFRESH_INTERVAL_MS) return
  lastRefreshAt = Date.now()
  listFriends().then(
    (friends) => ownerId === userId && setIncomingRequestCount(countIncomingRequests(friends)),
    () => undefined,
  )
}

/** Friend requests waiting for the signed-in person; refreshed on open and when the app comes back to the front. */
export function useIncomingRequestCount(): number {
  const auth = useAuth()
  const userId = auth.status === 'signedIn' ? auth.userId : undefined
  const count = useSyncExternalStore(subscribeIncomingRequests, getIncomingRequestCount)

  useEffect(() => {
    if (!userId) return
    refreshIfStale(userId)
    const handleVisible = () => document.visibilityState === 'visible' && refreshIfStale(userId)
    document.addEventListener('visibilitychange', handleVisible)
    return () => document.removeEventListener('visibilitychange', handleVisible)
  }, [userId])

  return userId && userId === ownerId ? count : 0
}
