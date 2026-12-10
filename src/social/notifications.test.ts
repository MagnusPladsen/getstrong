import type { HighFive } from './high-fives'
import { countUnseenHighFives, formatNotificationCount } from './notifications'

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
