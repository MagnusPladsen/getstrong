import type { ProfileSnapshot } from './profile-snapshot'
import { friendsByLatestWorkout, type Friend } from './social-api'

const RECENT_DAYS = 14
const DAY_MS = 86_400_000

/** Friends with a workout in the last two weeks, latest first. */
export function pickRecentFriendActivity(friends: Friend[], now: number): (Friend & { snapshot: ProfileSnapshot })[] {
  const since = now - RECENT_DAYS * DAY_MS
  return friendsByLatestWorkout(friends).filter((friend) => (friend.snapshot.recentWorkouts[0]?.startedAt ?? 0) >= since)
}
