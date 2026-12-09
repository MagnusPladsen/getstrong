import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import { startSession } from '@/session/session-repo'

beforeEach(async () => {
  await Promise.all([
    db.sessions.clear(),
    db.sessionExercises.clear(),
    db.sets.clear(),
    db.templates.clear(),
    db.exercises.clear(),
    db.settings.delete('communityStats'),
  ])
})

async function seedTemplate() {
  await db.exercises.add({
    id: 'jog',
    name: 'Treadmill Jog',
    group: 'cardio',
    equipment: 'machine',
    primaryMuscles: [],
    secondaryMuscles: [],
    instructions: [],
    setType: 'distance_time',
    isCustom: false,
    archived: false,
  })
  await db.templates.add({
    id: 'push',
    name: 'Push Day',
    isDefault: false,
    archived: false,
    exercises: [{ exerciseId: 'jog', sets: 1 }],
    updatedAt: 1,
  })
}

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )
}

test('should offer an empty workout when nothing is running', async () => {
  renderHome()
  expect(await screen.findByRole('button', { name: 'Start empty workout' })).toBeInTheDocument()
})

test('should show the running workout on the start tab', async () => {
  await startSession(db, {})
  renderHome()
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Workout' })).toHaveAttribute('aria-current', 'page')
})

test('should ask whether to start or view when a template is tapped', async () => {
  await seedTemplate()
  renderHome()
  await userEvent.click(await screen.findByRole('button', { name: /Push Day/ }))
  const sheet = await screen.findByRole('dialog', { name: 'Push Day' })
  expect(within(sheet).getByRole('link', { name: 'View and edit template' })).toHaveAttribute('href', '/templates/push')
})

test('should start the template workout from the sheet', async () => {
  await seedTemplate()
  renderHome()
  await userEvent.click(await screen.findByRole('button', { name: /Push Day/ }))
  const sheet = await screen.findByRole('dialog', { name: 'Push Day' })
  await userEvent.click(within(sheet).getByRole('button', { name: 'Start workout' }))
  await waitFor(async () => expect((await db.sessions.toArray()).map((session) => session.name)).toEqual(['Push Day']))
})

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'

test('should show Add to Home Screen steps when Install app is tapped on an iPhone', async () => {
  localStorage.clear()
  const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE_UA)
  renderHome()
  await userEvent.click(await screen.findByRole('button', { name: 'Install app' }))
  expect(screen.getByText('Choose “Add to Home Screen”, then tap Add.')).toBeInTheDocument()
  userAgent.mockRestore()
})

test('should link to every template when the start page shows only some', async () => {
  await db.templates.bulkAdd(['a', 'b', 'c', 'd'].map((id) => ({ id, name: `Built-in ${id}`, isDefault: true, archived: false, exercises: [], updatedAt: 1 })))
  renderHome()
  expect(await screen.findByRole('link', { name: 'All templates (4)' })).toHaveAttribute('href', '/templates')
})

test('should explain how the app works before the first workout', async () => {
  localStorage.clear()
  renderHome()
  expect(await screen.findByRole('region', { name: 'How GetStrong works' })).toBeInTheDocument()
})

test('should hide the how it works guide once dismissed', async () => {
  localStorage.clear()
  renderHome()
  await userEvent.click(await screen.findByRole('button', { name: 'Hide guide' }))
  expect(screen.queryByRole('region', { name: 'How GetStrong works' })).not.toBeInTheDocument()
})

test('should not offer installing on a desktop browser', async () => {
  renderHome()
  await screen.findByRole('button', { name: 'Start empty workout' })
  expect(screen.queryByRole('region', { name: 'Install GetStrong' })).not.toBeInTheDocument()
})

test('should keep the install tip hidden after it is dismissed', async () => {
  localStorage.clear()
  const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE_UA)
  const { unmount } = renderHome()
  await userEvent.click(await screen.findByRole('button', { name: 'Hide install tip' }))
  unmount()
  renderHome()
  await screen.findByRole('button', { name: 'Start empty workout' })
  expect(screen.queryByRole('region', { name: 'Install GetStrong' })).not.toBeInTheDocument()
  userAgent.mockRestore()
})

test('should show popular exercises and mark popular templates from community stats', async () => {
  await db.exercises.add({
    id: 'Barbell_Squat', name: 'Barbell Squat', group: 'legs', equipment: 'barbell', primaryMuscles: [], secondaryMuscles: [],
    instructions: [], setType: 'weight_reps', isCustom: false, archived: false,
  })
  await db.templates.add({ id: 'default-leg-day', name: 'Leg Day', exercises: [], isDefault: true, archived: false, updatedAt: 1 })
  await db.settings.put({
    key: 'communityStats',
    value: { fetchedAt: Date.now(), exercises: [{ id: 'Barbell_Squat', rank: 1 }], templates: [{ id: 'default-leg-day', rank: 1 }] },
  })
  render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )

  const strip = await screen.findByRole('region', { name: 'Popular with others' })
  expect(within(strip).getByText('Barbell Squat')).toBeInTheDocument()
  expect(screen.getByText('Popular')).toBeInTheDocument()
})
