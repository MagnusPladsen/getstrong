import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import { startSession } from '@/session/session-repo'

beforeEach(async () => {
  await Promise.all([db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear(), db.templates.clear()])
})

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )
}

test('offers Start workout when nothing is running', async () => {
  renderHome()
  expect(await screen.findByRole('button', { name: 'Start workout' })).toBeInTheDocument()
})

test('shows the in-progress banner instead of Start when a session is active', async () => {
  await startSession(db, {})
  renderHome()
  expect(await screen.findByRole('link', { name: /Workout in progress/ })).toHaveAttribute('href', '/workout')
  expect(screen.queryByRole('button', { name: 'Start workout' })).not.toBeInTheDocument()
})
