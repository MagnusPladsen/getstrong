import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { db } from '@/db/db'
import TabBar from './TabBar'

beforeEach(async () => {
  await Promise.all([db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear()])
})

function renderTabBar(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <TabBar />
    </MemoryRouter>,
  )
}

test('should put Workout in the middle of the five tabs', () => {
  renderTabBar('/')
  expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/', '/exercises', '/workout', '/progress', '/profile'])
})

test('should offer to start a workout when none is open', async () => {
  renderTabBar('/')
  expect(await screen.findByRole('link', { name: 'Workout' })).toHaveAttribute('href', '/workout')
  expect(screen.queryByRole('link', { name: 'Resume workout' })).not.toBeInTheDocument()
})

test('should offer to resume while a workout is open', async () => {
  await db.sessions.add({ id: 'running', name: 'Push Day', startedAt: Date.now(), comment: '' })
  renderTabBar('/')
  const resume = await screen.findByRole('link', { name: 'Resume workout' })
  expect(resume).toHaveAttribute('href', '/workout')
  expect(resume).toHaveTextContent('Resume')
})

test.each(['/workout', '/history', '/history/some-id', '/templates'])('should mark the centre button as the current tab on %s', (path) => {
  renderTabBar(path)
  expect(screen.getByRole('link', { name: 'Workout' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
})

test('should mark only Home as current on the home page', () => {
  renderTabBar('/')
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Workout' })).not.toHaveAttribute('aria-current')
})

test.each(['/profile/lifted', '/profile/records'])('should mark Progress, not Profile, as the current tab on %s', (path) => {
  renderTabBar(path)
  expect(screen.getByRole('link', { name: 'Progress' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Profile' })).not.toHaveAttribute('aria-current')
})
