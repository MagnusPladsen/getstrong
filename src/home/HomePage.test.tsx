import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { addExerciseToSession, finishSession, startSession, toggleSetDone, updateSet } from '@/session/session-repo'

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

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )
}

test('should show Add to Home Screen steps when Install app is tapped on an iPhone', async () => {
  localStorage.clear()
  const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE_UA)
  renderHome()
  await userEvent.click(await screen.findByRole('button', { name: 'Install app' }))
  expect(screen.getByText('Choose “Add to Home Screen”, then tap Add.')).toBeInTheDocument()
  userAgent.mockRestore()
})

test('should not offer installing on a desktop browser', async () => {
  renderHome()
  await screen.findByRole('button', { name: 'Start workout' })
  expect(screen.queryByRole('region', { name: 'Install GetStrong' })).not.toBeInTheDocument()
})

test('should keep the install tip hidden after it is dismissed', async () => {
  localStorage.clear()
  const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE_UA)
  const { unmount } = renderHome()
  await userEvent.click(await screen.findByRole('button', { name: 'Hide install tip' }))
  unmount()
  renderHome()
  await screen.findByRole('button', { name: 'Start workout' })
  expect(screen.queryByRole('region', { name: 'Install GetStrong' })).not.toBeInTheDocument()
  userAgent.mockRestore()
})

test('should show popular exercises on the Exercises tab', async () => {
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
    <MemoryRouter initialEntries={['/exercises']}>
      <App />
    </MemoryRouter>,
  )

  const strip = await screen.findByRole('region', { name: 'Popular with others' })
  expect(within(strip).getByText('Barbell Squat')).toBeInTheDocument()
})

test('should guide a brand-new user', async () => {
  localStorage.clear()
  renderHome()
  expect(await screen.findByRole('region', { name: 'How GetStrong works' })).toBeInTheDocument()
})

test('should leave what is new to the sheet after an update, with no banner on Home', async () => {
  localStorage.clear()
  await db.sessions.add({ id: 'done', name: 'Workout', startedAt: 1_000, endedAt: 2_000, comment: '' })
  renderHome()
  expect(await screen.findByRole('region', { name: 'Last workout' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /^New/ })).not.toBeInTheDocument()
  expect(localStorage.getItem('getstrong.whatsNewVisit')).toBeNull()
})

test('should swap Start workout for a resume card while a workout is running', async () => {
  await db.sessions.add({ id: 'running', name: 'Push Day', startedAt: Date.now(), comment: '' })
  render(
    <MemoryRouter initialEntries={['/profile', '/']} initialIndex={1}>
      <App />
    </MemoryRouter>,
  )
  const resume = await screen.findByRole('link', { name: 'Resume Push Day' })
  expect(resume).toHaveAttribute('href', '/workout')
  expect(resume).toHaveTextContent('Workout in progress')
  expect(screen.queryByRole('button', { name: 'Start workout' })).not.toBeInTheDocument()
})

const DAY_MS = 86_400_000
const bench: Exercise = {
  id: 'bench', name: 'Bench Press', group: 'chest', equipment: 'barbell', primaryMuscles: [], secondaryMuscles: [], instructions: [],
  setType: 'weight_reps', isCustom: false, archived: false,
}

/** A finished 45-minute workout with one 60 kg x 10 bench set, started the given number of days ago. */
async function seedFinishedWorkout(name: string, daysAgo: number): Promise<string> {
  await db.exercises.put(bench)
  const startedAt = Date.now() - daysAgo * DAY_MS
  const session = await startSession(db, { now: startedAt })
  await db.sessions.update(session.id, { name })
  const sessionExercise = await addExerciseToSession(db, session.id, bench.id, { sets: 1, warmupSets: 0 })
  const [set] = await db.sets.where('sessionExerciseId').equals(sessionExercise.id).toArray()
  await updateSet(db, set.id, { weightKg: 60, reps: 10 })
  await toggleSetDone(db, set.id)
  await finishSession(db, session.id, startedAt + 45 * 60_000)
  return session.id
}

test('should show the latest finished workout with links to it and to History', async () => {
  await seedFinishedWorkout('Old Legs', 9)
  const latestId = await seedFinishedWorkout('Push Day', 1)
  renderHome()
  const card = await screen.findByRole('region', { name: 'Last workout' })
  expect(within(card).getByRole('link', { name: /Push Day/ })).toHaveAttribute('href', `/history/${latestId}`)
  expect(within(card).getByText('Yesterday · 45 min · 600 kg')).toBeInTheDocument()
  expect(within(card).getByText('Bench Press')).toBeInTheDocument()
  expect(within(card).getByRole('link', { name: 'History' })).toHaveAttribute('href', '/history')
  expect(within(card).queryByText(/Old Legs/)).not.toBeInTheDocument()
})

test('should start the same workout again when Repeat workout is tapped', async () => {
  await seedFinishedWorkout('Push Day', 2)
  renderHome()
  await userEvent.click(await screen.findByRole('button', { name: 'Repeat workout' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  await waitFor(async () => {
    const open = (await db.sessions.toArray()).filter((session) => session.endedAt === undefined)
    expect(open.map((session) => session.name)).toEqual(['Push Day'])
    expect(await db.sessionExercises.where('sessionId').equals(open[0].id).count()).toBe(1)
  })
})

test('should not show a last workout before any workout is finished', async () => {
  renderHome()
  await screen.findByRole('button', { name: 'Start workout' })
  expect(screen.queryByRole('region', { name: 'Last workout' })).not.toBeInTheDocument()
})

test('should keep the last workout but hide Repeat while another workout is running', async () => {
  await seedFinishedWorkout('Push Day', 1)
  await db.sessions.add({ id: 'running', name: 'Pull Day', startedAt: Date.now(), comment: '' })
  render(
    <MemoryRouter initialEntries={['/profile', '/']} initialIndex={1}>
      <App />
    </MemoryRouter>,
  )
  const card = await screen.findByRole('region', { name: 'Last workout' })
  expect(within(card).getByRole('link', { name: /Push Day/ })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Repeat workout' })).not.toBeInTheDocument()
})

async function openStartSheet() {
  await userEvent.click(await screen.findByRole('button', { name: 'Start workout' }))
  return screen.findByRole('dialog', { name: 'Start workout' })
}

test('should ask how to start: empty, with help, from a template, or as a repeat of a past workout', async () => {
  await db.templates.add({ id: 'push', name: 'Push Day', isDefault: false, archived: false, exercises: [{ exerciseId: 'bench', sets: 3 }], updatedAt: 1 })
  await seedFinishedWorkout('Old Legs', 2)
  renderHome()
  const sheet = await openStartSheet()
  const names = within(sheet).getAllByRole('button').map((button) => button.getAttribute('aria-label'))
  expect(names).toEqual(['Empty workout', 'Start with help', 'From a template', 'Repeat a past workout'])
  expect(within(sheet).getByRole('button', { name: 'From a template' })).toHaveTextContent('1 template')
  expect(within(sheet).getByRole('button', { name: 'Repeat a past workout' })).toHaveTextContent('1 workout')
})

test('should keep the start sheet compact: no lists until a drawer is opened', async () => {
  await db.templates.add({ id: 'push', name: 'Push Day', isDefault: false, archived: false, exercises: [{ exerciseId: 'bench', sets: 3 }], updatedAt: 1 })
  await seedFinishedWorkout('Old Legs', 2)
  renderHome()
  const sheet = await openStartSheet()
  expect(within(sheet).queryByRole('button', { name: 'Start Push Day' })).not.toBeInTheDocument()
  expect(within(sheet).queryByRole('button', { name: 'Repeat Old Legs' })).not.toBeInTheDocument()
  expect(within(sheet).queryByRole('button', { name: 'See all templates' })).not.toBeInTheDocument()
})

test('should list the templates in a drawer opened from the start sheet', async () => {
  await db.templates.add({ id: 'push', name: 'Push Day', isDefault: false, archived: false, exercises: [{ exerciseId: 'bench', sets: 3 }], updatedAt: 1 })
  renderHome()
  await userEvent.click(within(await openStartSheet()).getByRole('button', { name: 'From a template' }))
  const drawer = await screen.findByRole('dialog', { name: 'From a template' })
  expect(within(drawer).getByRole('button', { name: 'Start Push Day' })).toHaveTextContent('1 exercise')
  expect(within(drawer).getByRole('link', { name: 'Edit templates' })).toHaveAttribute('href', '/templates')
})

test('should point a new person on Home to Start with help', async () => {
  renderHome()
  await userEvent.click(await screen.findByRole('button', { name: 'Start with help' }))
  expect(await screen.findByRole('heading', { name: 'What do you want to train?' })).toBeInTheDocument()
})

test('should repeat a past workout picked in the start sheet', async () => {
  await seedFinishedWorkout('Old Legs', 2)
  renderHome()
  await userEvent.click(within(await openStartSheet()).getByRole('button', { name: 'Repeat a past workout' }))
  const drawer = await screen.findByRole('dialog', { name: 'Repeat a past workout' })
  expect(within(drawer).getByRole('button', { name: 'Repeat Old Legs' })).toHaveTextContent('2 days ago · 1 exercise')
  await userEvent.click(within(drawer).getByRole('button', { name: 'Repeat Old Legs' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  const open = (await db.sessions.toArray()).filter((session) => session.endedAt === undefined)
  expect(open.map((session) => session.name)).toEqual(['Old Legs'])
})

test('should ask about the warm-up, then start an empty workout, when Empty workout is picked', async () => {
  renderHome()
  const sheet = await openStartSheet()
  await userEvent.click(within(sheet).getByRole('button', { name: 'Empty workout' }))
  expect(await screen.findByRole('heading', { name: 'How do you want to warm up?' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Skip warm-up' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog', { name: 'Start workout' })).not.toBeInTheDocument()
  expect((await db.sessions.toArray()).filter((session) => session.endedAt === undefined)).toHaveLength(1)
})
