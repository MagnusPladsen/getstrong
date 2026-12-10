import type { HighFive } from './high-fives'
import { countUnseenHighFives, formatNotificationCount, getNotificationsSeenAt, markNotificationsSeen, syncNotificationsSeen } from './notifications'

const remote = vi.hoisted(() => ({ seenAt: 0, saved: [] as number[] }))
vi.mock('./social-api', () => ({
  fetchNotificationsSeenAt: async () => remote.seenAt,
  saveNotificationsSeenAt: async (at: number) => void remote.saved.push(at),
}))

function highFive(createdAt: number, isMine = false): HighFive {
  return { friendId: 'f', isMine, username: 'anna', kind: 'workout', at: 1, createdAt }
}

describe('countUnseenHighFives', () => {
  it('should count only high-fives you got after you last looked', () => {
    expect(countUnseenHighFives([highFive(5), highFive(20), highFive(30, true)], 10)).toBe(1)
  })
})

describe('formatNotificationCount', () => {
  it('should read naturally for one and many', () => {
    expect([formatNotificationCount(1), formatNotificationCount(4)]).toEqual(['1 new notification', '4 new notifications'])
  })
})

describe('seen time across devices', () => {
  it('should pick up a newer seen time from another device', async () => {
    remote.seenAt = 5000
    syncNotificationsSeen('phone-user')
    await vi.waitFor(() => expect(getNotificationsSeenAt('phone-user')).toBe(5000))
  })

  it('should keep the local time when the other device saw less', async () => {
    markNotificationsSeen('laptop-user', 9000)
    remote.seenAt = 3000
    syncNotificationsSeen('laptop-user')
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(getNotificationsSeenAt('laptop-user')).toBe(9000)
  })

  it('should save the seen time for other devices', () => {
    markNotificationsSeen('tablet-user', 7000)
    expect(remote.saved).toContain(7000)
  })
})
