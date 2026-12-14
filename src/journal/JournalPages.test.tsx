import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import { toDateKey } from '@/lib/dates'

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
  const today = toDateKey(new Date())
  renderAt(`/journal/${today}`)

  await user.click(await screen.findByRole('button', { name: 'Mood 4 of 5' }))
  await user.type(screen.getByLabelText('Bodyweight (kg)'), '81,5')
  await user.type(screen.getByLabelText('Notes'), 'Felt strong')
  await user.click(screen.getByRole('button', { name: 'Save' }))

  await waitFor(async () =>
    expect(await db.journal.get(today)).toMatchObject({ mood: 4, bodyweightKg: 81.5, notes: 'Felt strong' }),
  )
  expect(await screen.findByText('Mood 4/5 · 81.5 kg')).toBeInTheDocument()
})

test('should show not found for an invalid date', async () => {
  renderAt('/journal/not-a-date')
  expect(await screen.findByText('Journal entry not found')).toBeInTheDocument()
})

test('should save body measurements in inches as centimetres when the unit is lb', async () => {
  await db.settings.put({ key: 'unit', value: 'lb' })
  const user = userEvent.setup()
  renderAt('/journal/2026-12-08')

  await user.click(await screen.findByText('Body measurements'))
  await user.type(screen.getByLabelText('Waist (in)'), '32')
  await user.type(screen.getByLabelText('Body fat (%)'), '18')
  await user.click(screen.getByRole('button', { name: 'Save' }))

  await waitFor(async () =>
    expect(await db.journal.get('2026-12-08')).toMatchObject({ bodyFatPercent: 18, measurementsCm: { waist: 81.28 } }),
  )
})

test('should open the measurements section when the entry already has some', async () => {
  await db.journal.put({ date: '2026-12-08', measurementsCm: { arm: 38 }, notes: '', updatedAt: 1 })
  renderAt('/journal/2026-12-08')
  expect(await screen.findByLabelText('Arm (cm)')).toBeVisible()
  expect(screen.getByLabelText('Arm (cm)')).toHaveValue('38')
})
