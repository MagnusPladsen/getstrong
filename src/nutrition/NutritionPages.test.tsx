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

test('should link to weekly protein history from the journal', async () => {
  renderAt('/journal')
  expect(await screen.findByRole('link', { name: 'Weekly protein history ›' })).toHaveAttribute('href', '/protein/history')
})

function food(id: string, proteinG: number) {
  return { id, kind: 'food' as const, proteinG, loggedAt: 0 }
}

test('should show how much protein is left when logging food', async () => {
  const today = toDateKey(new Date())
  await db.settings.put({ key: 'proteinTarget', value: { goal: 'muscle', bodyweightKg: 80 } })
  await db.journal.put({ date: today, notes: '', updatedAt: 0, foods: [food('a', 50)] })
  renderAt(`/journal/${today}/food`)
  expect(await screen.findByText('80 g to go')).toBeInTheDocument()
})

test('should send someone without a target to set their bodyweight when logging food', async () => {
  renderAt(`/journal/${toDateKey(new Date())}/food`)
  expect(await screen.findByRole('link', { name: 'Set your bodyweight to see how much you need' })).toHaveAttribute('href', '/protein')
})

test('should show today’s protein and a Log food link on the calculator', async () => {
  const today = toDateKey(new Date())
  await db.settings.put({ key: 'proteinTarget', value: { goal: 'muscle', bodyweightKg: 80 } })
  await db.journal.put({ date: today, notes: '', updatedAt: 0, foods: [food('a', 30)] })
  renderAt('/protein')
  expect(await screen.findByText('30 of 130 g protein')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Log food' })).toHaveAttribute('href', `/journal/${today}/food`)
})

test('should step back a week in protein history and not past the current week', async () => {
  const user = userEvent.setup()
  await db.journal.put({ date: '2026-01-05', notes: '', updatedAt: 0, foods: [food('a', 40)] })
  renderAt('/protein/history')
  expect(await screen.findByRole('heading', { name: 'Protein history' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Next week' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Previous week' }))
  expect(screen.getByText('Last week')).toBeInTheDocument()
})

test('should list journal entries one week at a time', async () => {
  const user = userEvent.setup()
  const today = toDateKey(new Date())
  await db.journal.put({ date: today, notes: 'Felt strong', updatedAt: 0 })
  await db.journal.put({ date: '2026-01-05', notes: 'Old note', updatedAt: 0 })
  renderAt('/journal')
  expect(await screen.findByRole('heading', { name: 'History' })).toBeInTheDocument()
  expect(screen.getAllByRole('link').some((link) => link.getAttribute('href') === '/journal/2026-01-05')).toBe(false)
  await user.click(screen.getByRole('button', { name: 'Previous week' }))
  expect(screen.getByText('Nothing logged this week.')).toBeInTheDocument()
})
