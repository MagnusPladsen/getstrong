import { useSyncExternalStore } from 'react'
import type { HighFive } from './high-fives'
import { useIncomingRequestCount } from './incoming-requests'
import { useHighFives } from './use-high-fives'

const SEEN_KEY = 'getstrong.notificationsSeenAt'
const listeners = new Set<() => void>()

function readSeenAt(): number {
  try {
    return Number(localStorage.getItem(SEEN_KEY)) || 0
  } catch {
    return 0
  }
}

let seenAt = readSeenAt()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getNotificationsSeenAt(): number {
  return seenAt
}

/** Marks every high-five so far as seen; friend requests stay counted until answered. */
export function markNotificationsSeen(now: number = Date.now()): void {
  seenAt = now
  try {
    localStorage.setItem(SEEN_KEY, String(now))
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
  const requestCount = useIncomingRequestCount()
  const highFives = useHighFives()
  const since = useSyncExternalStore(subscribe, () => seenAt)
  const unseen = highFives.status === 'ready' ? countUnseenHighFives(highFives.highFives, since) : 0
  return requestCount + unseen
}
