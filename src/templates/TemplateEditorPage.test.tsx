import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'

const squat: Exercise = {
  id: 'squat',
  name: 'Back Squat',
  group: 'legs',
  equipment: 'barbell',
  primaryMuscles: ['quadriceps'],
  secondaryMuscles: [],
  instructions: [],
  setType: 'weight_reps',
  isCustom: false,
  archived: false,
}
const press: Exercise = { ...squat, id: 'press', name: 'Push Press', group: 'shoulders', primaryMuscles: ['shoulders'] }

beforeEach(async () => {
  await db.exercises.clear()
  await db.templates.clear()
  await db.exercises.bulkAdd([squat, press])
  await db.templates.add({
    id: 'upper',
    name: 'Upper',
    isDefault: false,
    archived: false,
    exercises: [{ exerciseId: 'press', sets: 3 }],
    updatedAt: 1,
  })
})

function renderEditor() {
  return render(
    <MemoryRouter initialEntries={['/templates/upper']}>
      <App />
    </MemoryRouter>,
  )
}

test('should show the muscles a template trains', async () => {
  renderEditor()
  expect(await screen.findByRole('region', { name: 'Muscles worked' })).toHaveTextContent('Shoulders · 3 sets')
})

test('adds an exercise through the picker, changes sets and reorders', async () => {
  const user = userEvent.setup()
  renderEditor()
  expect(await screen.findByText('Push Press')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Add exercise' }))
  const picker = screen.getByRole('dialog')
  await user.click(await within(picker).findByRole('button', { name: /^Back Squat/ }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  await screen.findByText('Back Squat')
  await user.click(screen.getAllByRole('button', { name: 'More sets' })[1])
  expect(await screen.findByText('5 sets')).toBeInTheDocument()
  await user.click(screen.getAllByRole('checkbox', { name: 'Warm-up first' })[1])
  await user.click(screen.getAllByRole('button', { name: 'Move up' })[1])

  await waitFor(async () =>
    expect((await db.templates.get('upper'))?.exercises).toEqual([
      { exerciseId: 'squat', sets: 5, warmupSets: 0 },
      { exerciseId: 'press', sets: 3 },
    ]),
  )
})

test('shows a not-found state for a missing template', async () => {
  render(
    <MemoryRouter initialEntries={['/templates/missing']}>
      <App />
    </MemoryRouter>,
  )
  expect(await screen.findByText('Template not found')).toBeInTheDocument()
})
