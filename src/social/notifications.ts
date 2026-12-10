import { useSyncExternalStore } from 'react'
import { useAuth } from '@/sync/use-auth'
import type { HighFive } from './high-fives'
import { useIncomingRequestCount } from './incoming-requests'
import { useHighFives } from './use-high-fives'

const SEEN_KEY_PREFIX = 'getstrong.notificationsSeenAt.'
const listeners = new Set<() => void>()
/** Seen times per account, so people sharing a device each get their own count. */
const seenAtByUser = new Map<string, number>()

function readSeenAt(userId: string): number {
  try {
    return Number(localStorage.getItem(SEEN_KEY_PREFIX + userId)) || 0
  } catch {
    return 0
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getNotificationsSeenAt(userId: string): number {
  if (!seenAtByUser.has(userId)) seenAtByUser.set(userId, readSeenAt(userId))
  return seenAtByUser.get(userId) ?? 0
}

/** Marks every high-five so far as seen for this account; friend requests stay counted until answered. */
export function markNotificationsSeen(userId: string, now: number = Date.now()): void {
  seenAtByUser.set(userId, now)
  try {
    localStorage.setItem(SEEN_KEY_PREFIX + userId, String(now))
  } catch {
    // Private mode: the count still resets for this visit.
  }
  listeners.forEach((listener) => listener())
}

export function countUnseenHighFives(highFives: HighFive[], since: number): number {
  return highFives.filter((item) => !item.isMine && item.createdAt > since).length
}

export function formatNotificationCount(count: number): string {
  return `${count} new ${count === 1 ? 'notification' : 'notifications'}`
}

/** Friend requests waiting plus high-fives you have not seen yet. */
export function useNotificationCount(): number {
  const auth = useAuth()
  const userId = auth.status === 'signedIn' ? auth.userId : ''
  const requestCount = useIncomingRequestCount()
  const highFives = useHighFives()
  const since = useSyncExternalStore(subscribe, () => (userId ? getNotificationsSeenAt(userId) : 0))
  const unseen = highFives.status === 'ready' ? countUnseenHighFives(highFives.highFives, since) : 0
  return requestCount + unseen
}
