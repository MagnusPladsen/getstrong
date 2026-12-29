import type { Friend } from './social-api'

/** Shorter queries match too many people and are never sent. */
export const MIN_SEARCH_LENGTH = 2
/** Longer queries are cut, here and on the server. */
export const MAX_SEARCH_LENGTH = 30
/** How long typing must pause before a search is sent. */
export const SEARCH_DEBOUNCE_MS = 300

const MAX_LEVEL = 9999

/** Someone found by search. Only what a public profile already shows. */
export interface FoundProfile {
  username: string
  /** Missing when their profile has no level yet. */
  level?: number
}

/** How the signed-in person already relates to a username. */
export type FriendRelation =
  | { kind: 'none' }
  | { kind: 'friends' }
  | { kind: 'requested' }
  | { kind: 'incoming'; friendshipId: string }

/** Turns what someone typed into the form the server searches for: lower case, no spaces around it, no leading @. */
export function normalizeSearchQuery(text: string): string {
  return text.trim().toLowerCase().replace(/^@+/, '').trim().slice(0, MAX_SEARCH_LENGTH)
}

/** Whether a normalized query is long enough to search for. */
export function isSearchable(query: string): boolean {
  return query.length >= MIN_SEARCH_LENGTH
}

/** Reads the server's search rows, dropping anything malformed. */
export function parseFoundProfiles(rows: unknown): FoundProfile[] {
  if (!Array.isArray(rows)) return []
  return rows.flatMap((row: unknown): FoundProfile[] => {
    if (typeof row !== 'object' || row === null) return []
    const { username, level } = row as { username?: unknown; level?: unknown }
    if (typeof username !== 'string' || username === '') return []
    const hasLevel = typeof level === 'number' && Number.isInteger(level) && level >= 1 && level <= MAX_LEVEL
    return [hasLevel ? { username, level } : { username }]
  })
}

/** Whether you are already friends with a username, asked them, or they asked you. */
export function relationTo(username: string, friends: Friend[]): FriendRelation {
  const friend = friends.find((candidate) => candidate.username === username)
  if (!friend) return { kind: 'none' }
  if (friend.status === 'accepted') return { kind: 'friends' }
  return friend.isIncoming ? { kind: 'incoming', friendshipId: friend.id } : { kind: 'requested' }
}
