import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'

beforeEach(async () => {
  await db.journal.clear()
  await db.settings.clear()
})

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

test('should save an entry and list it on the journal page', async () => {
  const user = userEvent.setup()
  renderAt('/journal/2026-12-08')

  await user.click(await screen.findByRole('button', { name: 'Mood 4 of 5' }))
  await user.type(screen.getByLabelText('Bodyweight (kg)'), '81,5')
  await user.type(screen.getByLabelText('Notes'), 'Felt strong')
  await user.click(screen.getByRole('button', { name: 'Save' }))

  await waitFor(async () =>
    expect(await db.journal.get('2026-12-08')).toMatchObject({ mood: 4, bodyweightKg: 81.5, notes: 'Felt strong' }),
  )
  expect(await screen.findByText('Mood 4/5 · 81.5 kg')).toBeInTheDocument()
})

test('should show not found for an invalid date', async () => {
  renderAt('/journal/not-a-date')
  expect(await screen.findByText('Journal entry not found')).toBeInTheDocument()
})
