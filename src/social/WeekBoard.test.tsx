import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { Friend } from './social-api'
import { WeekBoard, WeekRankLink } from './WeekBoard'

vi.mock('./use-my-week', () => ({ useMyWeek: () => ({ workouts: 1, minutes: 30 }) }))

const anna: Friend = {
  id: 'a', username: 'anna', status: 'accepted', isIncoming: false,
  snapshot: {
    level: 1, rank: 'Rookie', weekStreak: 0, workouts: 2, minutes: 80, records: 0, achievementsEarned: 0, latestAchievementIds: [], milestones: [],
    recentWorkouts: [{ name: 'Push', startedAt: Date.now(), minutes: 40, exerciseCount: 2, exercises: [] }, { name: 'Pull', startedAt: Date.now(), minutes: 40, exerciseCount: 2, exercises: [] }],
  },
}

test('should rank you among friends this week', () => {
  render(<WeekBoard friends={[anna]} />)
  expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['1@anna2 workouts · 80 min', '2You1 workout · 30 min'])
})

test('should show your place on Home', () => {
  render(<MemoryRouter><WeekRankLink friends={[anna]} /></MemoryRouter>)
  expect(screen.getByRole('link')).toHaveTextContent('You’re #2 of 2 this week')
})

test('should stay hidden without friends sharing their profile', () => {
  const { container } = render(<WeekBoard friends={[]} />)
  expect(container).toBeEmptyDOMElement()
})
