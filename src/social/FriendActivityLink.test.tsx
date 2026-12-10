import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { FriendActivityLink } from './FriendActivityLink'
import type { Friend } from './social-api'

const api = vi.hoisted(() => ({ setHighFive: vi.fn(async () => undefined) }))

vi.mock('@/sync/use-auth', () => ({ useAuth: () => ({ status: 'signedIn', email: '', userId: 'row-user' }) }))
vi.mock('./social-api', () => ({
  listHighFives: async () => [],
  listHighFiveCounts: async () => ({}),
  setHighFive: api.setHighFive,
}))

const friend: Friend = {
  id: 'f1',
  username: 'anna',
  status: 'accepted',
  isIncoming: false,
  snapshot: {
    level: 2, rank: 'Rookie', weekStreak: 1, workouts: 1, minutes: 30, records: 0, achievementsEarned: 0, latestAchievementIds: [], milestones: [],
    recentWorkouts: [{ name: 'Push', startedAt: 1000, minutes: 30, exerciseCount: 2, exercises: [] }],
  },
}

test('should high-five a friend’s latest workout from their row without opening it', async () => {
  const user = userEvent.setup()
  render(<MemoryRouter><FriendActivityLink friend={friend} /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: "High-five @anna's latest workout" }))
  expect(api.setHighFive).toHaveBeenCalledWith('f1', { kind: 'workout', at: 1000 }, true)
})
