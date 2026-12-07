import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import App from '@/App'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'

const curl: Exercise = {
  id: 'curl',
  name: 'Cable Curl',
  group: 'arms',
  equipment: 'cable',
  primaryMuscles: ['biceps'],
  secondaryMuscles: [],
  instructions: [],
  setType: 'weight_reps',
  isCustom: true,
  archived: false,
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await db.exercises.clear()
  await db.exercises.add(curl)
})

afterEach(() => {
  vi.restoreAllMocks()
})

test('/exercises/new shows the form, not the detail page', async () => {
  renderAt('/exercises/new')
  expect(await screen.findByLabelText('Name')).toBeInTheDocument()
  expect(screen.queryByText('Exercise not found')).not.toBeInTheDocument()
})

test('creating an exercise saves it and opens its detail page', async () => {
  const user = userEvent.setup()
  renderAt('/exercises/new')
  await user.type(await screen.findByLabelText('Name'), 'Sled Push')
  await user.selectOptions(screen.getByLabelText('Group'), 'legs')
  await user.selectOptions(screen.getByLabelText('Set type'), 'Distance + time')
  await user.click(screen.getByRole('button', { name: 'Create exercise' }))
  expect(await screen.findByRole('heading', { name: 'Sled Push' })).toBeInTheDocument()
  const saved = await db.exercises.where('name').equals('Sled Push').first()
  expect(saved).toMatchObject({ group: 'legs', equipment: 'other', setType: 'distance_time', isCustom: true })
})

test('a muscle chosen as secondary leaves the primary selection', async () => {
  const user = userEvent.setup()
  renderAt('/exercises/new')
  const primary = within(await screen.findByRole('group', { name: 'Primary muscles' }))
  const secondary = within(screen.getByRole('group', { name: 'Secondary muscles' }))
  await user.click(primary.getByRole('button', { name: 'Chest' }))
  await user.click(secondary.getByRole('button', { name: 'Chest' }))
  expect(primary.getByRole('button', { name: 'Chest' })).toHaveAttribute('aria-pressed', 'false')
  expect(secondary.getByRole('button', { name: 'Chest' })).toHaveAttribute('aria-pressed', 'true')
})

test('shows the error inline when the name is a duplicate', async () => {
  const user = userEvent.setup()
  renderAt('/exercises/new')
  await user.type(await screen.findByLabelText('Name'), 'cable curl')
  await user.click(screen.getByRole('button', { name: 'Create exercise' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('An exercise with this name already exists')
})

test('editing prefills the form and saves changes', async () => {
  const user = userEvent.setup()
  renderAt('/exercises/curl/edit')
  const name = await screen.findByLabelText('Name')
  expect(name).toHaveValue('Cable Curl')
  await user.clear(name)
  await user.type(name, 'Rope Curl')
  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  expect(await screen.findByRole('heading', { name: 'Rope Curl' })).toBeInTheDocument()
})

test('archiving asks for confirmation, then returns to the list without the exercise', async () => {
  const user = userEvent.setup()
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
  renderAt('/exercises/curl/edit')
  await user.click(await screen.findByRole('button', { name: 'Archive exercise' }))
  expect((await db.exercises.get('curl'))?.archived).toBe(false)
  await user.click(screen.getByRole('button', { name: 'Archive exercise' }))
  expect(await screen.findByRole('heading', { name: 'Exercises' })).toBeInTheDocument()
  expect(confirm).toHaveBeenCalledTimes(2)
  expect((await db.exercises.get('curl'))?.archived).toBe(true)
  expect(screen.queryByText('Cable Curl')).not.toBeInTheDocument()
})
