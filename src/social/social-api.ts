import type { Locale } from '@/i18n/locales'
import type { GetStrongDb } from '@/db/db'
import { getSupabase } from '@/sync/supabase-client'
import { isSearchable, normalizeSearchQuery, parseFoundProfiles, type FoundProfile } from './friend-search'
import { parseHighFiveCounts, parseHighFiveRows, type HighFive, type HighFiveTarget } from './high-fives'
import { buildProfileSnapshot, parseProfileSnapshot, type ProfileSnapshot } from './profile-snapshot'
import { t } from '@/i18n/translate'

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/

export interface MyProfile {
  username: string
  isPublic: boolean
}

export interface PublicProfile {
  username: string
  snapshot: ProfileSnapshot
  updatedAt: string
}

export interface Friend {
  id: string
  username: string
  status: 'pending' | 'accepted'
  isIncoming: boolean
  snapshot?: ProfileSnapshot
}

/** A failed server call, keeping the server's error code so callers can tell the cases apart. */
export class SocialError extends Error {
  readonly code: string | undefined

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'SocialError'
    this.code = code
  }
}

/** Server error codes the app reacts to. */
export const SOCIAL_ERROR_CODES = {
  /** No profile has that username. */
  notFound: 'P0002',
  /** The request makes no sense as asked, e.g. the caller has no username yet. */
  invalid: '22023',
  /** A cap was reached: too many searches or open requests. */
  limitReached: '54000',
  /** PostgREST: the server has no such function (its migration is not applied yet). */
  missingFunction: 'PGRST202',
} as const

async function requireClient() {
  const client = await getSupabase()
  if (!client) throw new Error(t('social.errors.unavailable'))
  return client
}

async function currentUserId(): Promise<string | undefined> {
  const { data } = await (await requireClient()).auth.getSession()
  return data.session?.user.id
}

export function publicProfileUrl(username: string): string {
  return `${window.location.origin}/u/${username}`
}

export async function getMyProfile(): Promise<MyProfile | null> {
  const { data, error } = await (await requireClient()).from('public_profiles').select('username, is_public').maybeSingle()
  if (error) throw new Error(error.message)
  return data ? { username: data.username as string, isPublic: data.is_public as boolean } : null
}

/** Creates or updates the signed-in person's profile, publishing a fresh snapshot. */
export async function saveMyProfile(db: GetStrongDb, profile: MyProfile): Promise<void> {
  const username = profile.username.trim().toLowerCase()
  if (!USERNAME_PATTERN.test(username)) throw new Error(t('social.errors.usernameRule'))
  const userId = await currentUserId()
  if (!userId) throw new Error(t('social.errors.signInFirst'))
  const snapshot = await buildProfileSnapshot(db)
  const { error } = await (await requireClient())
    .from('public_profiles')
    .upsert({ user_id: userId, username, is_public: profile.isPublic, snapshot, updated_at: new Date().toISOString() })
  if (error) throw new Error(error.code === '23505' ? t('social.errors.usernameTaken') : error.message)
}

/** Refreshes the published snapshot after a sync; does nothing without a public profile. */
export async function publishSnapshotIfPublic(db: GetStrongDb): Promise<void> {
  const client = await getSupabase()
  const userId = client ? await currentUserId() : undefined
  if (!client || !userId) return
  const snapshot = await buildProfileSnapshot(db)
  await client
    .from('public_profiles')
    .update({ snapshot, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('is_public', true)
}

export async function getPublicProfile(username: string): Promise<PublicProfile | null> {
  const { data, error } = await (await requireClient()).rpc('get_public_profile', { p_username: username })
  if (error) throw new Error(error.message)
  const row = (data as { username: string; snapshot: unknown; updated_at: string }[] | null)?.[0]
  const snapshot = row ? parseProfileSnapshot(row.snapshot) : undefined
  return row && snapshot ? { username: row.username, snapshot, updatedAt: row.updated_at } : null
}

export async function sendFriendRequest(username: string): Promise<'pending' | 'accepted'> {
  const { data, error } = await (await requireClient()).rpc('send_friend_request', { p_username: username.trim() })
  if (error) throw new SocialError(error.message, error.code)
  return data === 'accepted' ? 'accepted' : 'pending'
}

export type ProfileSearchOutcome =
  | { status: 'found'; people: FoundProfile[] }
  /** The server can't search yet; add friends by exact username instead. */
  | { status: 'unsupported' }
  /** The caller has to pick a username before searching. */
  | { status: 'needsUsername' }
  /** Too many searches in a short time. */
  | { status: 'rateLimited' }

let isProfileSearchMissing = false

/** Whether the server has shown it can't search by a close spelling. Remembered until the app reloads. */
export function isProfileSearchUnsupported(): boolean {
  return isProfileSearchMissing
}

/** Forgets that search was missing, so each test starts fresh. */
export function resetProfileSearchSupport(): void {
  isProfileSearchMissing = false
}

/**
 * Finds people with a public profile whose username is close to the query. Never throws for the
 * expected cases (server without search, no username yet, too many searches); throws when the call fails.
 */
export async function searchProfiles(text: string, signal?: AbortSignal): Promise<ProfileSearchOutcome> {
  const query = normalizeSearchQuery(text)
  if (isProfileSearchMissing) return { status: 'unsupported' }
  if (!isSearchable(query)) return { status: 'found', people: [] }
  const call = (await requireClient()).rpc('search_profiles', { p_query: query })
  const { data, error, status } = await (signal ? call.abortSignal(signal) : call)
  if (!error) return { status: 'found', people: parseFoundProfiles(data) }
  if (error.code === SOCIAL_ERROR_CODES.missingFunction || status === 404) {
    isProfileSearchMissing = true
    return { status: 'unsupported' }
  }
  if (error.code === SOCIAL_ERROR_CODES.invalid) return { status: 'needsUsername' }
  if (error.code === SOCIAL_ERROR_CODES.limitReached) return { status: 'rateLimited' }
  throw new SocialError(error.message, error.code)
}

export async function acceptFriendRequest(id: string): Promise<void> {
  const { error } = await (await requireClient()).rpc('accept_friend_request', { p_id: id })
  if (error) throw new Error(error.message)
}

/** Declines, cancels or unfriends. */
export async function removeFriendship(id: string): Promise<void> {
  const { error } = await (await requireClient()).from('friendships').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

interface FriendRow {
  id: string
  username: string
  status: string
  is_incoming: boolean
  snapshot: unknown
}

export async function listFriends(): Promise<Friend[]> {
  const { data, error } = await (await requireClient()).rpc('list_friends')
  if (error) throw new Error(error.message)
  return ((data as FriendRow[] | null) ?? []).map((row) => ({
    id: row.id,
    username: row.username,
    status: row.status === 'accepted' ? 'accepted' : 'pending',
    isIncoming: row.is_incoming,
    snapshot: parseProfileSnapshot(row.snapshot),
  }))
}

/** When a friend last trained or reached a milestone. */
export function latestActivityAt(snapshot: ProfileSnapshot): number {
  return Math.max(snapshot.recentWorkouts[0]?.startedAt ?? 0, snapshot.milestones[0]?.at ?? 0)
}

/** Accepted friends with a public profile, most recently active first. */
export function friendsByLatestActivity(friends: Friend[]): (Friend & { snapshot: ProfileSnapshot })[] {
  const latest = (friend: { snapshot: ProfileSnapshot }) => latestActivityAt(friend.snapshot)
  return friends
    .filter((friend): friend is Friend & { snapshot: ProfileSnapshot } => friend.status === 'accepted' && friend.snapshot !== undefined)
    .sort((first, second) => latest(second) - latest(first))
}

export async function listHighFives(): Promise<HighFive[]> {
  const { data, error } = await (await requireClient()).rpc('list_high_fives')
  if (error) throw new Error(error.message)
  return parseHighFiveRows(data)
}

export async function setHighFive(friendId: string, target: HighFiveTarget, isGiving: boolean): Promise<void> {
  const name = isGiving ? 'give_high_five' : 'take_back_high_five'
  const { error } = await (await requireClient()).rpc(name, { p_friendship: friendId, p_kind: target.kind, p_at: target.at })
  if (error) throw new Error(error.message)
}

/** High-five totals on friends' workouts and milestones; empty if the server does not have counts yet. */
export async function listHighFiveCounts(): Promise<Record<string, number>> {
  const { data, error } = await (await requireClient()).rpc('high_five_counts')
  if (error) return {}
  return parseHighFiveCounts(data)
}

/** When you last opened Notifications on any device; 0 when unknown. */
export async function fetchNotificationsSeenAt(): Promise<number> {
  const { data, error } = await (await requireClient()).rpc('notifications_seen_at')
  if (error) throw new Error(error.message)
  return Number(data) || 0
}

export async function saveNotificationsSeenAt(at: number): Promise<void> {
  const { error } = await (await requireClient()).rpc('mark_notifications_seen', { p_at: Math.round(at) })
  if (error) throw new Error(error.message)
}

/** The language lets the push worker write friend notifications the way this device reads them. */
export async function savePushSubscription(endpoint: string, p256dh: string, auth: string, locale: Locale): Promise<void> {
  const { error } = await (await requireClient()).rpc('save_push_subscription', {
    p_endpoint: endpoint,
    p_p256dh: p256dh,
    p_auth: auth,
    p_locale: locale,
  })
  if (error) throw new Error(error.message)
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  const { error } = await (await requireClient()).rpc('remove_push_subscription', { p_endpoint: endpoint })
  if (error) throw new Error(error.message)
}

/** Blocks the other person in a request or friendship and ends it; they can't ask again or notify you. */
export async function blockFriendship(id: string): Promise<void> {
  const { error } = await (await requireClient()).rpc('block_friendship', { p_id: id })
  if (error) throw new Error(error.message)
}

export async function unblockUser(username: string): Promise<void> {
  const { error } = await (await requireClient()).rpc('unblock_user', { p_username: username })
  if (error) throw new Error(error.message)
}

export async function listBlocked(): Promise<string[]> {
  const { data, error } = await (await requireClient()).rpc('list_blocked')
  if (error) throw new Error(error.message)
  return ((data ?? []) as { username: unknown }[]).map((row) => row.username).filter((username): username is string => typeof username === 'string')
}
