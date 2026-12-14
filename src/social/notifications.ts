import { useEffect, useSyncExternalStore } from 'react'
import { useAuth } from '@/sync/use-auth'
import type { HighFive } from './high-fives'
import { useIncomingRequestCount } from './incoming-requests'
import { fetchNotificationsSeenAt, saveNotificationsSeenAt } from './social-api'
import { useHighFives } from './use-high-fives'
import { t } from '@/i18n/translate'

const SEEN_KEY_PREFIX = 'getstrong.notificationsSeenAt.'
const listeners = new Set<() => void>()
/** Seen times per account, so people sharing a device each get their own count. */
const seenAtByUser = new Map<string, number>()
const syncedUsers = new Set<string>()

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

function storeSeenAt(userId: string, at: number): void {
  if (at <= getNotificationsSeenAt(userId)) return
  seenAtByUser.set(userId, at)
  try {
    localStorage.setItem(SEEN_KEY_PREFIX + userId, String(at))
  } catch {
    // Private mode: the count still resets for this visit.
  }
  listeners.forEach((listener) => listener())
}

/** Marks every high-five so far as seen for this account on every device; friend requests stay counted until answered. */
export function markNotificationsSeen(userId: string, now: number = Date.now()): void {
  storeSeenAt(userId, now)
  saveNotificationsSeenAt(now).catch(() => undefined)
}

/** Picks up a newer seen time from another device, once per account per app start. */
export function syncNotificationsSeen(userId: string): void {
  if (syncedUsers.has(userId)) return
  syncedUsers.add(userId)
  fetchNotificationsSeenAt().then(
    (remoteAt) => storeSeenAt(userId, remoteAt),
    () => syncedUsers.delete(userId),
  )
}

export function countUnseenHighFives(highFives: HighFive[], since: number): number {
  return highFives.filter((item) => !item.isMine && item.createdAt > since).length
}

export function formatNotificationCount(count: number): string {
  return t('social.notifications.count', { count })
}

/** Friend requests waiting plus high-fives you have not seen yet. */
export function useNotificationCount(): number {
  const auth = useAuth()
  const userId = auth.status === 'signedIn' ? auth.userId : ''
  const requestCount = useIncomingRequestCount()
  const highFives = useHighFives()
  const since = useSyncExternalStore(subscribe, () => (userId ? getNotificationsSeenAt(userId) : 0))
  useEffect(() => {
    if (userId) syncNotificationsSeen(userId)
  }, [userId])
  const unseen = highFives.status === 'ready' ? countUnseenHighFives(highFives.highFives, since) : 0
  return requestCount + unseen
}
