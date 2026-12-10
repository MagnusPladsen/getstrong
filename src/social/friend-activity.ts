import type { ProfileSnapshot } from './profile-snapshot'
import { friendsByLatestActivity, latestActivityAt, type Friend } from './social-api'

const RECENT_DAYS = 14
const DAY_MS = 86_400_000

/** Friends who trained or reached a milestone in the last two weeks, latest first. */
export function pickRecentFriendActivity(friends: Friend[], now: number): (Friend & { snapshot: ProfileSnapshot })[] {
  const since = now - RECENT_DAYS * DAY_MS
  return friendsByLatestActivity(friends).filter((friend) => latestActivityAt(friend.snapshot) >= since)
}
