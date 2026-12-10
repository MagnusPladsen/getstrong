import type { SharedMilestone } from './milestones'
import type { ProfileSnapshot } from './profile-snapshot'
import type { Friend } from './social-api'
import { pickRecentFriendActivity } from './friend-activity'

const DAY = 86_400_000
const NOW = 100 * DAY

function friend(username: string, lastWorkoutAt?: number, milestones: SharedMilestone[] = []): Friend {
  const snapshot: ProfileSnapshot = {
    level: 1, rank: 'Rookie', weekStreak: 0, workouts: 1, minutes: 30, records: 0, achievementsEarned: 0, latestAchievementIds: [],
    milestones,
    recentWorkouts: lastWorkoutAt === undefined ? [] : [{ name: 'Push', startedAt: lastWorkoutAt, minutes: 30, exerciseCount: 3, exercises: [] }],
  }
  return { id: username, username, status: 'accepted', isIncoming: false, snapshot }
}

describe('pickRecentFriendActivity', () => {
  it('should list friends who trained in the last two weeks, latest first', () => {
    const picked = pickRecentFriendActivity([friend('old', NOW - 20 * DAY), friend('a', NOW - 3 * DAY), friend('b', NOW - DAY)], NOW)
    expect(picked.map((item) => item.username)).toEqual(['b', 'a'])
  })

  it('should list a friend whose latest news is a level-up', () => {
    const leveled = friend('leveled', NOW - 20 * DAY, [{ kind: 'level', level: 7, at: NOW - 2 * DAY }])
    const picked = pickRecentFriendActivity([friend('a', NOW - 3 * DAY), leveled], NOW)
    expect(picked.map((item) => item.username)).toEqual(['leveled', 'a'])
  })

  it('should list nobody when no friend has trained lately', () => {
    expect(pickRecentFriendActivity([friend('old', NOW - 20 * DAY), friend('never')], NOW)).toEqual([])
  })
})
