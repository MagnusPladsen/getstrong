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
  await Promise.all([db.exercises.clear(), db.templates.clear(), db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear()])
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

test('suggests an exercise that fits the template and adds it with one tap', async () => {
  const user = userEvent.setup()
  renderEditor()
  expect(await screen.findByText('Push Press')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Add exercise' }))
  const suggested = await screen.findByRole('region', { name: 'Suggested' })
  expect(within(suggested).queryByRole('button', { name: /^Push Press\./ })).not.toBeInTheDocument()
  await user.click(within(suggested).getByRole('button', { name: /^Back Squat\./ }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await screen.findByText('Added Back Squat')).toBeInTheDocument()
  await waitFor(async () => expect((await db.templates.get('upper'))?.exercises.map((entry) => entry.exerciseId)).toEqual(['press', 'squat']))
})

test('adds an exercise through the picker, changes sets and reorders with the keyboard', async () => {
  const user = userEvent.setup()
  renderEditor()
  expect(await screen.findByText('Push Press')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Add exercise' }))
  const picker = screen.getByRole('dialog')
  // The row in the list: the suggestion above it carries its reason after a full stop.
  await user.click(await within(picker).findByRole('button', { name: /^Back Squat(?!\.)/ }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await screen.findByText('Added Back Squat')).toBeInTheDocument()

  await user.click(screen.getAllByRole('button', { name: 'More sets' })[1])
  expect(await screen.findByText('5 sets')).toBeInTheDocument()
  await user.click(screen.getAllByRole('switch', { name: 'Warm-up first' })[1])
  screen.getByRole('button', { name: 'Move Back Squat' }).focus()
  await user.keyboard('{ArrowUp}')

  expect(await screen.findByText('Back Squat moved to position 1 of 2')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Move Back Squat' })).toHaveFocus()
  await waitFor(async () =>
    expect((await db.templates.get('upper'))?.exercises).toEqual([
      { exerciseId: 'squat', sets: 5, warmupSets: 0 },
      { exerciseId: 'press', sets: 3 },
    ]),
  )
})

test('should remove an exercise without asking and put it back with Undo', async () => {
  const user = userEvent.setup()
  await db.templates.update('upper', {
    exercises: [
      { exerciseId: 'press', sets: 3, supersetId: 'pair' },
      { exerciseId: 'squat', sets: 4, supersetId: 'pair' },
    ],
  })
  renderEditor()

  await user.click(await screen.findByRole('button', { name: 'Remove Push Press' }))
  expect(screen.queryByText('Push Press')).not.toBeInTheDocument()
  expect(screen.getByText('Removed Push Press')).toBeInTheDocument()
  await waitFor(async () => expect((await db.templates.get('upper'))?.exercises).toEqual([{ exerciseId: 'squat', sets: 4 }]))

  await user.click(screen.getByRole('button', { name: 'Undo' }))
  expect(screen.getByText('Push Press')).toBeInTheDocument()
  await waitFor(async () =>
    expect((await db.templates.get('upper'))?.exercises).toEqual([
      { exerciseId: 'press', sets: 3, supersetId: 'pair' },
      { exerciseId: 'squat', sets: 4, supersetId: 'pair' },
    ]),
  )
})

test('should say that changes save by themselves and confirm a new name', async () => {
  const user = userEvent.setup()
  renderEditor()

  const nameField = await screen.findByRole('textbox', { name: 'Template name' })
  expect(screen.getByText('Changes save as you go.')).toBeInTheDocument()
  await user.clear(nameField)
  await user.type(nameField, 'Upper A{Enter}')

  expect(await screen.findByText('Name saved')).toBeInTheDocument()
  expect((await db.templates.get('upper'))?.name).toBe('Upper A')
})

test('should duplicate from the options menu and say what the copy is called', async () => {
  const user = userEvent.setup()
  renderEditor()

  await user.click(await screen.findByRole('button', { name: 'Template options' }))
  await user.click(within(screen.getByRole('dialog', { name: 'Upper' })).getByRole('button', { name: 'Duplicate' }))

  expect(await screen.findByText('Copied as Upper (copy)')).toBeInTheDocument()
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Template name' })).toHaveValue('Upper (copy)'))
  expect((await db.templates.toArray()).map((template) => template.name).sort()).toEqual(['Upper', 'Upper (copy)'])
})

test('should archive from the options menu, go back to the list and offer Undo', async () => {
  const user = userEvent.setup()
  renderEditor()

  await user.click(await screen.findByRole('button', { name: 'Template options' }))
  await user.click(within(screen.getByRole('dialog', { name: 'Upper' })).getByRole('button', { name: 'Archive template' }))

  expect(await screen.findByText('Archived Upper')).toBeInTheDocument()
  expect(await screen.findByRole('button', { name: 'New template' })).toBeInTheDocument()
  expect((await db.templates.get('upper'))?.archived).toBe(true)

  await user.click(screen.getByRole('button', { name: 'Undo' }))
  expect(await screen.findByRole('link', { name: /Upper/ })).toHaveAttribute('href', '/templates/upper')
  expect((await db.templates.get('upper'))?.archived).toBe(false)
})

test('should start a workout from the template', async () => {
  const user = userEvent.setup()
  renderEditor()

  await user.click(await screen.findByRole('button', { name: 'Start workout' }))

  // A template holds its own warm-up, so nothing is asked.
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'How do you want to warm up?' })).not.toBeInTheDocument()
  expect((await db.sessions.toArray()).map((session) => session.templateId)).toEqual(['upper'])
})

describe('a template without a warm-up', () => {
  const treadmill: Exercise = { ...squat, id: 'Running_Treadmill', name: 'Treadmill Jog / Run', group: 'cardio', equipment: 'machine', primaryMuscles: ['quadriceps'], setType: 'distance_time' }
  const jacks: Exercise = { ...squat, id: 'Jumping_Jacks', name: 'Jumping Jacks', group: 'cardio', equipment: 'body only', setType: 'bodyweight_reps' }
  const pushup: Exercise = { ...squat, id: 'pushup', name: 'Push-Up', group: 'chest', equipment: 'body only', primaryMuscles: ['chest'], setType: 'bodyweight_reps' }
  const entryIds = async () => (await db.templates.get('upper'))?.exercises.map((entry) => entry.exerciseId)

  beforeEach(async () => {
    await db.exercises.bulkAdd([treadmill, jacks, pushup])
  })

  it('should offer to add one, put five easy minutes first and take it back with Undo', async () => {
    const user = userEvent.setup()
    renderEditor()
    expect(await screen.findByText('This template has no warm-up. Add 5 easy minutes first.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add a warm-up' }))
    expect(await screen.findByText('Warm-up added')).toBeInTheDocument()
    await waitFor(async () =>
      expect((await db.templates.get('upper'))?.exercises).toEqual([
        { exerciseId: 'Running_Treadmill', sets: 1, warmupSets: 1, durationSec: 300 },
        { exerciseId: 'press', sets: 3 },
      ]),
    )
    expect(screen.queryByRole('button', { name: 'Add a warm-up' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(async () => expect(await entryIds()).toEqual(['press']))
    expect(await screen.findByRole('button', { name: 'Add a warm-up' })).toBeInTheDocument()
  })

  it('should suggest jumping jacks when every exercise can be done at home', async () => {
    const user = userEvent.setup()
    await db.templates.update('upper', { exercises: [{ exerciseId: 'pushup', sets: 3 }] })
    renderEditor()
    expect(await screen.findByText('This template has no warm-up. Add jumping jacks first.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add a warm-up' }))
    await waitFor(async () => expect((await db.templates.get('upper'))?.exercises[0]).toEqual({ exerciseId: 'Jumping_Jacks', sets: 3, warmupSets: 3, reps: 20, repsTo: 30 }))
  })

  it('should say nothing when the template already starts with cardio, or is still empty', async () => {
    await db.templates.update('upper', { exercises: [{ exerciseId: 'Running_Treadmill', sets: 1, warmupSets: 1 }, { exerciseId: 'press', sets: 3 }] })
    const { unmount } = renderEditor()
    expect(await screen.findByText('Push Press')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add a warm-up' })).not.toBeInTheDocument()
    unmount()

    await db.templates.update('upper', { exercises: [] })
    renderEditor()
    expect(await screen.findByRole('button', { name: 'Add exercise' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add a warm-up' })).not.toBeInTheDocument()
  })
})

test('should not offer to start while another workout is running', async () => {
  await db.sessions.add({ id: 'running', name: 'Legs', startedAt: 1, comment: '' })
  renderEditor()

  await waitFor(() => expect(screen.getByRole('button', { name: 'Start workout' })).toBeDisabled())
  expect(screen.getByText('Finish your current workout to start this one.')).toBeInTheDocument()
})

test('shows a not-found state for a missing template', async () => {
  render(
    <MemoryRouter initialEntries={['/templates/missing']}>
      <App />
    </MemoryRouter>,
  )
  expect(await screen.findByText('Template not found')).toBeInTheDocument()
})

describe('target reps', () => {
  it('should save a rep range typed on an exercise and show it again', async () => {
    const user = userEvent.setup()
    renderEditor()
    const from = await screen.findByRole('textbox', { name: 'Target reps for Push Press' })
    expect(from).toHaveValue('')
    await user.type(from, '8')
    await user.type(screen.getByRole('textbox', { name: 'Top of the rep range for Push Press' }), '12')
    await user.tab()
    await waitFor(async () => expect((await db.templates.get('upper'))?.exercises).toEqual([{ exerciseId: 'press', sets: 3, reps: 8, repsTo: 12 }]))
  })

  it('should show the target a template already has, and clear it when the fields are emptied', async () => {
    await db.templates.update('upper', { exercises: [{ exerciseId: 'press', sets: 3, reps: 10 }] })
    const user = userEvent.setup()
    renderEditor()
    const from = await screen.findByRole('textbox', { name: 'Target reps for Push Press' })
    await waitFor(() => expect(from).toHaveValue('10'))
    await user.clear(from)
    await user.tab()
    await waitFor(async () => expect((await db.templates.get('upper'))?.exercises).toEqual([{ exerciseId: 'press', sets: 3 }]))
  })

  it('should leave a template without targets untouched when nothing is typed', async () => {
    const user = userEvent.setup()
    renderEditor()
    const from = await screen.findByRole('textbox', { name: 'Target reps for Push Press' })
    await user.click(from)
    await user.tab()
    expect(await db.templates.get('upper')).toMatchObject({ exercises: [{ exerciseId: 'press', sets: 3 }], updatedAt: 1 })
  })
})
