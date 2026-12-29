import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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

beforeEach(async () => {
  await Promise.all([
    db.exercises.clear(),
    db.templates.clear(),
    db.sessions.clear(),
    db.sessionExercises.clear(),
    db.sets.clear(),
    db.settings.delete('communityStats'),
  ])
  await db.exercises.add(squat)
  await db.templates.bulkAdd([
    { id: 'legs', name: 'Legs', isDefault: false, archived: false, exercises: [{ exerciseId: 'squat', sets: 3 }], updatedAt: 1 },
    { id: 'old', name: 'Old plan', isDefault: false, archived: true, exercises: [{ exerciseId: 'squat', sets: 2 }], updatedAt: 2 },
    { id: 'left-empty', name: 'New template', isDefault: false, archived: true, exercises: [], updatedAt: 3 },
  ])
})

function renderTemplates() {
  return render(
    <MemoryRouter initialEntries={['/templates']}>
      <App />
    </MemoryRouter>,
  )
}

test('should open the editor from the row and say what is in the template', async () => {
  renderTemplates()
  const row = await screen.findByRole('link', { name: /Legs/ })
  expect(row).toHaveAttribute('href', '/templates/legs')
  expect(row).toHaveTextContent('1 exercise · Back Squat')
})

test('should start a template straight from the list', async () => {
  const user = userEvent.setup()
  renderTemplates()

  await user.click(await screen.findByRole('button', { name: 'Start Legs' }))
  const sheet = await screen.findByRole('dialog', { name: 'Legs' })
  expect(within(sheet).getByRole('list', { name: 'Exercises' })).toHaveTextContent('Back Squat3 sets')
  await user.click(within(sheet).getByRole('button', { name: 'Start workout' }))
  await user.click(await screen.findByRole('button', { name: 'Skip warm-up' }))

  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect((await db.sessions.toArray()).map((session) => session.templateId)).toEqual(['legs'])
})

test('should hide the start buttons while a workout is running', async () => {
  await db.sessions.add({ id: 'running', name: 'Push', startedAt: 1, comment: '' })
  renderTemplates()

  expect(await screen.findByText('Finish your current workout to start a template.')).toBeInTheDocument()
  expect(await screen.findByRole('link', { name: /Legs/ })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Start Legs' })).not.toBeInTheDocument()
})

test('should restore an archived template, and skip ones that were left empty', async () => {
  const user = userEvent.setup()
  renderTemplates()

  await user.click(await screen.findByRole('button', { name: 'Archived templates (1)' }))
  await user.click(screen.getByRole('button', { name: 'Restore Old plan' }))

  expect(await screen.findByText('Restored Old plan')).toBeInTheDocument()
  expect(await screen.findByRole('link', { name: /Old plan/ })).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByRole('button', { name: /Archived templates/ })).not.toBeInTheDocument())
})

test('should archive a template when its row is swiped left, and bring it back with Undo', async () => {
  const user = userEvent.setup()
  renderTemplates()
  const row = (await screen.findByRole('link', { name: /Legs/ })).closest('li') as HTMLElement
  const finger = { pointerId: 1, pointerType: 'touch', isPrimary: true, clientY: 20 }

  fireEvent.pointerDown(row, { ...finger, clientX: 300 })
  fireEvent.pointerMove(row, { ...finger, clientX: 200 })
  fireEvent.pointerMove(row, { ...finger, clientX: 60 })
  fireEvent.pointerUp(row, { ...finger, clientX: 60 })

  expect(await screen.findByText('Archived Legs')).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByRole('link', { name: /Legs/ })).not.toBeInTheDocument())
  expect((await db.templates.get('legs'))?.archived).toBe(true)

  await user.click(screen.getByRole('button', { name: 'Undo' }))
  expect(await screen.findByRole('link', { name: /Legs/ })).toBeInTheDocument()
  expect((await db.templates.get('legs'))?.archived).toBe(false)
})
