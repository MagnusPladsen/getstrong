import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { startOfWeek } from '@/progress/weekly-muscle-sets'
import type { XpProfile } from '@/xp/xp-engine'
import { useXpProfile } from '@/xp/load-xp'
import HomePage from './HomePage'

vi.mock('@/xp/load-xp', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/xp/load-xp')>()),
  useXpProfile: vi.fn(),
  useXpData: vi.fn(),
}))

function renderHome() {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.mocked(useXpProfile).mockReturnValue(undefined)
})

test('draws the week card from the last visit while the workouts are still being read', async () => {
  localStorage.setItem('gs-home-week', JSON.stringify({ weekStart: startOfWeek(Date.now()), done: 2, goal: 5, streak: 4 }))
  renderHome()
  expect(await screen.findByRole('link', { name: /This week.*2 of 5 workouts.*4-week streak/ })).toBeInTheDocument()
})

test('keeps the card\'s room on a first visit and fills it once the numbers are in', async () => {
  const { container, rerender } = renderHome()
  await screen.findByRole('button', { name: 'Start workout' })
  expect(container.querySelector('[data-week-card="placeholder"]')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /This week/ })).not.toBeInTheDocument()

  vi.mocked(useXpProfile).mockReturnValue({ thisWeekWorkouts: 1, weeklyGoal: 3, currentWeekStreak: 0 } as XpProfile)
  rerender(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('link', { name: /1 of 3 workouts/ })).toBeInTheDocument()
  expect(container.querySelector('[data-week-card="placeholder"]')).not.toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('gs-home-week') ?? '{}')).toMatchObject({ done: 1, goal: 3, streak: 0 })
})
