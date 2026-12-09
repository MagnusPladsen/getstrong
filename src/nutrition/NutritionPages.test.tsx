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

test('should calculate and save a protein target from bodyweight and goal', async () => {
  const user = userEvent.setup()
  renderAt('/protein')

  await user.type(await screen.findByLabelText('Your bodyweight (kg)'), '80')
  await user.click(screen.getByRole('button', { name: /Lose fat, keep muscle/ }))
  expect(screen.getByText('175 g')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Save as my daily target' }))

  await waitFor(async () => expect((await db.settings.get('proteinTarget'))?.value).toEqual({ goal: 'cutting', bodyweightKg: 80 }))
})

test('should prefill a protein shake and count it toward today', async () => {
  const user = userEvent.setup()
  const today = toDateKey(new Date())
  await db.settings.put({ key: 'proteinTarget', value: { goal: 'muscle', bodyweightKg: 80 } })
  renderAt(`/journal/${today}/food`)

  await user.click(await screen.findByRole('button', { name: 'Protein shake' }))
  expect(screen.getByLabelText('Protein (g)')).toHaveValue('25')
  await user.click(screen.getByRole('button', { name: 'Add' }))

  expect(await screen.findByText('25 of 130 g')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Journal note' })).toBeInTheDocument()
})

test('should log creatine by amount without protein', async () => {
  const user = userEvent.setup()
  renderAt('/journal/2026-12-09/food')

  await user.click(await screen.findByRole('button', { name: 'Creatine' }))
  expect(screen.queryByLabelText('Protein (g)')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Add' }))

  await waitFor(async () => expect((await db.journal.get('2026-12-09'))?.foods).toMatchObject([{ kind: 'creatine', amountG: 5 }]))
})

test('should offer both a journal note and food logging on the journal page', async () => {
  renderAt('/journal')
  expect(await screen.findByRole('link', { name: 'Journal note' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Log food' })).toBeInTheDocument()
})
