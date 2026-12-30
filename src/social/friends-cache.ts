import { parseProfileSnapshot } from './profile-snapshot'
import type { Friend } from './social-api'

const CACHE_KEY = 'gs-home-friends'
/** Older than this, the list says too little about what friends train now to be worth showing. */
const MAX_AGE_MS = 7 * 86_400_000

interface StoredFriends {
  userId: string
  savedAt: number
  friends: unknown[]
}

function toFriend(value: unknown): Friend[] {
  if (typeof value !== 'object' || value === null) return []
  const { id, username, status, isIncoming, snapshot } = value as Record<string, unknown>
  if (typeof id !== 'string' || typeof username !== 'string' || (status !== 'pending' && status !== 'accepted')) return []
  const friend: Friend = { id, username, status, isIncoming: isIncoming === true }
  const parsed = parseProfileSnapshot(snapshot)
  if (parsed) friend.snapshot = parsed
  return [friend]
}

/**
 * The friends list from the last visit, so Home can draw the friends card at once instead of adding it
 * when the network answers. Only for the same signed-in person, and only for a week.
 */
export function readCachedFriends(userId: string, now: number = Date.now()): Friend[] | undefined {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (raw === null) return undefined
    const stored = JSON.parse(raw) as Partial<StoredFriends> | null
    if (!stored || stored.userId !== userId || typeof stored.savedAt !== 'number' || !Array.isArray(stored.friends)) return undefined
    if (now - stored.savedAt > MAX_AGE_MS || stored.savedAt > now) return undefined
    return stored.friends.flatMap(toFriend)
  } catch {
    return undefined
  }
}

export function writeCachedFriends(userId: string, friends: Friend[], now: number = Date.now()): void {
  try {
    const stored: StoredFriends = { userId, savedAt: now, friends }
    localStorage.setItem(CACHE_KEY, JSON.stringify(stored))
  } catch {
    // Private mode or a full disk: the card then waits for the network, as before.
  }
}

/** Called when nobody is signed in, so one person's friends never show for the next. */
export function clearCachedFriends(): void {
  try {
    localStorage.removeItem(CACHE_KEY)
  } catch {
    // Nothing was stored.
  }
}
