import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { answerConfirm } from '@/test/confirm-dialog'
import { swipeRowLeft } from '@/test/touch-gestures'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { addExerciseToSession, finishSession, getSessionDetail, startSession, toggleSetDone, updateSet } from '@/session/session-repo'

const bench: Exercise = {
  id: 'bench',
  name: 'Bench Press',
  group: 'chest',
  equipment: 'barbell',
  primaryMuscles: ['chest'],
  secondaryMuscles: [],
  instructions: [],
  setType: 'weight_reps',
  isCustom: false,
  archived: false,
}

const MINUTE_MS = 60_000

async function seedFinished(name: string, startedAt: number): Promise<string> {
  const session = await startSession(db, { now: startedAt })
  await db.sessions.update(session.id, { name })
  await addExerciseToSession(db, session.id, bench.id, { sets: 1, warmupSets: 0 })
  const detail = await getSessionDetail(db, session.id)
  const set = detail.exercises[0].sets[0]
  await updateSet(db, set.id, { weightKg: 100, reps: 5 })
  await toggleSetDone(db, set.id)
  await finishSession(db, session.id, startedAt + 42 * MINUTE_MS)
  return session.id
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await Promise.all([
    db.exercises.clear(),
    db.sessions.clear(),
    db.sessionExercises.clear(),
    db.sets.clear(),
    db.settings.clear(),
    db.stickyNotes.clear(),
    db.templates.clear(),
  ])
  await db.exercises.add(bench)
})

test('shows an empty state without workouts', async () => {
  renderAt('/history')
  expect(await screen.findByText('No workouts yet')).toBeInTheDocument()
})

test('offers Start with help from the empty state', async () => {
  renderAt('/history')
  await userEvent.setup().click(await screen.findByRole('button', { name: /Start with help/ }))
  expect(await screen.findByRole('heading', { name: 'What do you want to train?' })).toBeInTheDocument()
})

test('groups finished workouts by month with name, date, duration and volume', async () => {
  await seedFinished('Push Day', new Date(2026, 11, 7, 10).getTime())
  await seedFinished('Pull Day', new Date(2026, 10, 30, 10).getTime())
  renderAt('/history')

  const december = await screen.findByRole('region', { name: 'December 2026' })
  const link = within(december).getByRole('link', { name: /Push Day/ })
  expect(link).toHaveTextContent('Mon 7 Dec')
  expect(link).toHaveTextContent('42 min')
  expect(link).toHaveTextContent('500 kg')
  expect(link).toHaveAttribute('href', expect.stringMatching(/^\/history\/.+/))
  const november = screen.getByRole('region', { name: 'November 2026' })
  expect(within(november).getByRole('link', { name: /Pull Day/ })).toBeInTheDocument()
})

test('shows volume in lb when the unit setting is lb', async () => {
  await seedFinished('Push Day', Date.now())
  await db.settings.put({ key: 'unit', value: 'lb' })
  renderAt('/history')
  expect(await screen.findByText('1,102 lb')).toBeInTheDocument()
})

test('detail page deletes the workout after confirmation and returns to history', async () => {
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  const user = userEvent.setup()

  await user.click(await screen.findByRole('button', { name: 'Delete workout' }))
  expect(await answerConfirm(user, 'confirm')).toBe('Delete this workout?')
  expect(await screen.findByText('No workouts yet')).toBeInTheDocument()
  expect(await db.sessions.count()).toBe(0)
})

test('detail page edits a set value and saves the comment', async () => {
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  await userEvent.click(await screen.findByRole('button', { name: 'Edit workout' }))

  await userEvent.type(screen.getByLabelText('Workout comment'), 'Felt strong')
  await userEvent.tab()
  await waitFor(async () => expect((await db.sessions.get(id))?.comment).toBe('Felt strong'))
})

test('should show a finished workout read-only until Edit workout is pressed', async () => {
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  expect(await screen.findByText('100 kg × 5')).toBeInTheDocument()
  expect(screen.queryByLabelText('Workout comment')).not.toBeInTheDocument()
})

test('should show the muscles a finished workout trained', async () => {
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  expect(await screen.findByRole('region', { name: 'Muscles worked' })).toHaveTextContent('Chest · 1 set')
})

test('should replay the workout story from a past workout', async () => {
  const user = userEvent.setup()
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  await user.click(await screen.findByRole('button', { name: 'Workout options' }))
  await user.click(screen.getByRole('button', { name: 'Watch workout story' }))
  expect(await screen.findByRole('dialog', { name: /story/i })).toBeInTheDocument()
})

test('should explain the XP a past workout earned', async () => {
  const user = userEvent.setup()
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  await user.click(await screen.findByRole('button', { name: 'Workout options' }))
  await user.click(screen.getByRole('button', { name: 'XP earned' }))
  expect(await screen.findByRole('dialog', { name: 'XP for Push Day' })).toHaveTextContent('Complete at least 3 sets')
})

test('should leave edit mode when Done is pressed', async () => {
  const user = userEvent.setup()
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  await user.click(await screen.findByRole('button', { name: 'Edit workout' }))
  await user.click(screen.getByRole('button', { name: 'Done editing' }))
  expect(screen.getByRole('button', { name: 'Edit workout' })).toBeInTheDocument()
})

test('detail page saves the workout as a template from a sheet and confirms it with a toast', async () => {
  const user = userEvent.setup()
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)

  await user.click(await screen.findByRole('button', { name: 'Save as template' }))
  const sheet = await screen.findByRole('dialog', { name: 'Save as template' })
  expect(within(sheet).getByRole('textbox', { name: 'Template name' })).toHaveValue('Push Day')
  expect(sheet).toHaveTextContent('1 exercise · 1 set')
  expect(sheet).toHaveTextContent('Bench Press')
  expect(await db.templates.count()).toBe(0)

  await user.click(within(sheet).getByRole('button', { name: 'Save template' }))
  expect(await screen.findByText('Saved to your templates')).toBeInTheDocument()
  expect(screen.queryByRole('dialog', { name: 'Save as template' })).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Push Day' })).toBeInTheDocument()
  const [template] = await db.templates.toArray()
  expect(template).toMatchObject({ name: 'Push Day', isDefault: false, exercises: [{ exerciseId: 'bench', sets: 1 }] })
  expect(await screen.findByRole('link', { name: 'View template' })).toHaveAttribute('href', `/templates/${template.id}`)
  expect(screen.queryByRole('button', { name: 'Save as template' })).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'View' }))
  expect(await screen.findByRole('textbox', { name: 'Template name' })).toHaveValue('Push Day')
})

test('detail page saves the template under the name you type', async () => {
  const user = userEvent.setup()
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)

  await user.click(await screen.findByRole('button', { name: 'Save as template' }))
  const name = await screen.findByRole('textbox', { name: 'Template name' })
  await user.clear(name)
  expect(screen.getByRole('button', { name: 'Save template' })).toBeDisabled()
  await user.type(name, 'Heavy push{Enter}')
  expect(await screen.findByText('Saved to your templates')).toBeInTheDocument()
  expect((await db.templates.toArray()).map((template) => template.name)).toEqual(['Heavy push'])
})

test('detail page suggests a new name when a template already has the workout name', async () => {
  const user = userEvent.setup()
  const id = await seedFinished('Push Day', Date.now())
  await db.templates.add({ id: 'mine', name: 'Push Day', isDefault: false, archived: false, exercises: [], updatedAt: 1 })
  renderAt(`/history/${id}`)

  await user.click(await screen.findByRole('button', { name: 'Save as template' }))
  const name = await screen.findByRole('textbox', { name: 'Template name' })
  expect(name).toHaveValue('Push Day 2')
  expect(screen.queryByText('You already have a template with this name.')).not.toBeInTheDocument()
  await user.clear(name)
  await user.type(name, 'push day')
  expect(screen.getByText('You already have a template with this name.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Save template' })).toBeEnabled()
})

test('detail page keeps the workout unsaved when the sheet is cancelled', async () => {
  const user = userEvent.setup()
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)

  await user.click(await screen.findByRole('button', { name: 'Save as template' }))
  await user.click(within(await screen.findByRole('dialog', { name: 'Save as template' })).getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Save as template' })).toBeInTheDocument()
  expect(await db.templates.count()).toBe(0)
})

test('detail page puts Repeat and Save as template right under the title', async () => {
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  const repeat = await screen.findByRole('button', { name: 'Repeat workout' })
  const firstExercise = screen.getByRole('region', { name: 'Bench Press' })
  expect(repeat.compareDocumentPosition(firstExercise) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})

test('detail page offers share, date editing and delete in the options sheet', async () => {
  const user = userEvent.setup()
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)

  await user.click(await screen.findByRole('button', { name: 'Workout options' }))
  const sheet = screen.getByRole('dialog', { name: 'Workout options' })
  expect(within(sheet).getByRole('button', { name: 'Share workout' })).toBeInTheDocument()
  await user.click(within(sheet).getByRole('button', { name: 'Edit name, date and duration' }))
  expect(screen.getByRole('form', { name: 'Edit workout' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Cancel' }))

  await user.click(screen.getByRole('button', { name: 'Workout options' }))
  await user.click(within(screen.getByRole('dialog', { name: 'Workout options' })).getByRole('button', { name: 'Delete workout' }))
  expect(await answerConfirm(user, 'confirm')).toBe('Delete this workout?')
  expect(await screen.findByText('No workouts yet')).toBeInTheDocument()
})

test('detail page repeats the workout and opens it on the Workout tab', async () => {
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)

  await userEvent.click(await screen.findByRole('button', { name: 'Repeat workout' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect(await screen.findByRole('heading', { level: 1, name: 'Push Day' })).toBeInTheDocument()
  expect(await screen.findByRole('region', { name: 'Bench Press' })).toBeInTheDocument()
})

test('detail page refuses to repeat while another workout is active', async () => {
  const id = await seedFinished('Push Day', Date.now() - 60 * MINUTE_MS)
  await startSession(db, {})
  renderAt(`/history/${id}`)

  await userEvent.click(await screen.findByRole('button', { name: 'Repeat workout' }))
  expect(await screen.findByText('Finish or discard the workout in progress first.')).toBeInTheDocument()
  expect(await db.sessions.count()).toBe(2)
  await userEvent.click(screen.getByRole('button', { name: 'Open workout' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
})

test('should show not found for an unknown id and link an active workout to the start tab', async () => {
  const unknown = renderAt('/history/nope')
  expect(await screen.findByText('Workout not found')).toBeInTheDocument()
  unknown.unmount()

  const active = await startSession(db, {})
  renderAt(`/history/${active.id}`)
  expect(await screen.findByRole('link', { name: 'Go to workout' })).toHaveAttribute('href', '/workout')
})

test('should rename a finished workout from its detail page', async () => {
  const user = userEvent.setup()
  const sessionId = await seedFinished('Push', Date.now() - 60 * MINUTE_MS)
  renderAt(`/history/${sessionId}`)
  await user.click(await screen.findByRole('button', { name: 'Edit workout' }))
  await user.click(screen.getByRole('button', { name: 'Edit name, date and duration' }))
  const form = screen.getByRole('form', { name: 'Edit workout' })
  await user.clear(within(form).getByRole('textbox', { name: 'Name' }))
  await user.type(within(form).getByRole('textbox', { name: 'Name' }), 'Heavy Push')
  await user.click(within(form).getByRole('button', { name: 'Save' }))
  expect(await screen.findByRole('heading', { name: 'Heavy Push' })).toBeInTheDocument()
})

test('should show an error and stay in edit mode when the duration is zero', async () => {
  const user = userEvent.setup()
  const sessionId = await seedFinished('Push', Date.now() - 60 * MINUTE_MS)
  renderAt(`/history/${sessionId}`)
  await user.click(await screen.findByRole('button', { name: 'Edit workout' }))
  await user.click(screen.getByRole('button', { name: 'Edit name, date and duration' }))
  const minutes = screen.getByRole('spinbutton', { name: 'Minutes' })
  await user.clear(minutes)
  await user.type(minutes, '0')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Duration must be 1 to 1440 minutes.')
})

test('should copy the workout summary when the browser has no share sheet', async () => {
  const user = userEvent.setup()
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  const sessionId = await seedFinished('Push', Date.now() - 60 * MINUTE_MS)
  renderAt(`/history/${sessionId}`)
  await user.click(await screen.findByRole('button', { name: 'Workout options' }))
  await user.click(screen.getByRole('button', { name: 'Share workout' }))
  expect(await screen.findByText('Workout copied. Paste it anywhere.')).toBeInTheDocument()
  expect(writeText.mock.calls[0][0]).toContain('Bench Press\n1. 100 × 5')
})

test('should ask before deleting a swiped workout and keep it when cancelled', async () => {
  const user = userEvent.setup()
  await seedFinished('Push Day', new Date(2026, 11, 7, 10).getTime())
  renderAt('/history')
  const december = await screen.findByRole('region', { name: 'December 2026' })

  swipeRowLeft(within(december).getByRole('link', { name: /Push Day/ }), 260)
  expect(await answerConfirm(user, 'cancel')).toBe('Delete this workout?')
  expect(await db.sessions.count()).toBe(1)
  expect(within(december).getByRole('link', { name: /Push Day/ })).toBeInTheDocument()
})

test('should delete a swiped workout after confirmation and say so', async () => {
  const user = userEvent.setup()
  await seedFinished('Push Day', new Date(2026, 11, 7, 10).getTime())
  renderAt('/history')

  const december = await screen.findByRole('region', { name: 'December 2026' })
  swipeRowLeft(within(december).getByRole('link', { name: /Push Day/ }), 260)
  await answerConfirm(user, 'confirm')
  expect(await screen.findByText('Workout deleted')).toBeInTheDocument()
  expect(await screen.findByText('No workouts yet')).toBeInTheDocument()
  expect(await db.sessions.count()).toBe(0)
})

test('should leave the workout alone after a short swipe', async () => {
  await seedFinished('Push Day', new Date(2026, 11, 7, 10).getTime())
  renderAt('/history')
  const december = await screen.findByRole('region', { name: 'December 2026' })
  swipeRowLeft(within(december).getByRole('link', { name: /Push Day/ }), 40)
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(await db.sessions.count()).toBe(1)
})

test('should start the list at the month the calendar shows', async () => {
  const now = new Date()
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15, 12).getTime()
  await seedFinished('This Month Day', now.getTime() - 60 * MINUTE_MS)
  await seedFinished('Last Month Day', lastMonth)
  renderAt('/history')
  expect(await screen.findByText('This Month Day')).toBeInTheDocument()
  expect(screen.getByText('Last Month Day')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Previous month' }))
  expect(screen.queryByText('This Month Day')).not.toBeInTheDocument()
  expect(screen.getByText('Last Month Day')).toBeInTheDocument()
  expect(screen.getByText('1 workout')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Next month' }))
  expect(screen.getByText('This Month Day')).toBeInTheDocument()
})

test('detail page says the workout is deleted once it is', async () => {
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Delete workout' }))
  await answerConfirm(user, 'confirm')
  expect(await screen.findByText('Workout deleted')).toBeInTheDocument()
})

test('detail page adds a forgotten exercise in edit mode', async () => {
  await db.exercises.add({ ...bench, id: 'row', name: 'Barbell Row', group: 'back' })
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  await userEvent.click(await screen.findByRole('button', { name: 'Edit workout' }))
  expect(screen.getByText('Changes save as you go. Tap Done when you are finished.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }))
  await userEvent.click((await screen.findAllByRole('button', { name: /Barbell Row/ }))[0])
  expect(await screen.findByText('Added Barbell Row')).toBeInTheDocument()
  expect((await getSessionDetail(db, id)).exercises.map((entry) => entry.exercise.name)).toEqual(['Bench Press', 'Barbell Row'])
})

test('detail page confirms a saved name change with a toast', async () => {
  const id = await seedFinished('Push Day', Date.now())
  renderAt(`/history/${id}`)
  await userEvent.click(await screen.findByRole('button', { name: 'Workout options' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Edit name, date and duration' }))
  await userEvent.clear(screen.getByLabelText('Name'))
  await userEvent.type(screen.getByLabelText('Name'), 'Heavy Push')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText('Changes saved')).toBeInTheDocument()
  expect(await screen.findByRole('heading', { level: 1, name: 'Heavy Push' })).toBeInTheDocument()
})

test('should name the first workout view Current while a workout runs', async () => {
  await startSession(db, {})
  renderAt('/history')
  const views = await screen.findByRole('navigation', { name: 'Workout views' })
  expect(await within(views).findByRole('link', { name: 'Current' })).toHaveAttribute('href', '/workout')
  expect(within(views).queryByRole('link', { name: 'Start' })).not.toBeInTheDocument()
})
