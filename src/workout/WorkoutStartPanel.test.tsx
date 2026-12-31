import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import { finishSession, startSession, toggleSetDone } from '@/session/session-repo'
import { touchDrag } from '@/test/touch-gestures'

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

function renderWorkoutTab() {
  return render(
    <MemoryRouter initialEntries={['/workout']}>
      <App />
    </MemoryRouter>,
  )
}

async function openDrawer(name: 'From a template' | 'Repeat a past workout') {
  await userEvent.click(await screen.findByRole('button', { name }))
  return screen.findByRole('dialog', { name })
}

test('should offer an empty workout when nothing is running', async () => {
  renderWorkoutTab()
  expect(await screen.findByRole('button', { name: 'Empty workout' })).toBeInTheDocument()
})

test('should show the running workout on the start tab', async () => {
  await startSession(db, {})
  renderWorkoutTab()
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  // The open workout drawer covers the phone's tab bar, so the tab is there but not reachable.
  expect(screen.getByRole('link', { name: 'Resume workout', hidden: true })).toHaveAttribute('aria-current', 'page')
})

test('should order the ways to start: empty, with help, then a template or a repeat', async () => {
  localStorage.setItem('getstrong.howItWorksDismissed', '1')
  renderWorkoutTab()
  await screen.findByRole('button', { name: 'Empty workout' })
  const names = within(screen.getByRole('main')).getAllByRole('button').map((button) => button.getAttribute('aria-label'))
  expect(names).toEqual(['Empty workout', 'Start with help', 'From a template', 'Repeat a past workout'])
})

test('should say how much is behind each drawer button', async () => {
  await seedTemplate()
  renderWorkoutTab()
  expect(await screen.findByRole('button', { name: 'From a template' })).toHaveTextContent('1 template')
  expect(screen.getByRole('button', { name: 'Repeat a past workout' })).toHaveTextContent('None yet')
})

test('should start the template workout when its row in the drawer is tapped', async () => {
  await seedTemplate()
  renderWorkoutTab()
  const drawer = await openDrawer('From a template')
  await userEvent.click(within(drawer).getByRole('button', { name: 'Start Push Day' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect((await db.sessions.toArray()).map((session) => session.name)).toEqual(['Push Day'])
  expect(screen.queryByRole('dialog', { name: 'From a template' })).not.toBeInTheDocument()
})

test('should list your own templates before the built-in ones', async () => {
  await seedTemplate()
  await db.templates.add({ id: 'built-in', name: 'Built-in Day', isDefault: true, archived: false, exercises: [], updatedAt: 1 })
  renderWorkoutTab()
  const drawer = await openDrawer('From a template')
  const names = within(drawer).getAllByRole('button').map((button) => button.getAttribute('aria-label'))
  expect(names).toEqual(['Start Push Day', 'Start Built-in Day'])
  expect(within(drawer).getByRole('region', { name: 'Your templates' })).toBeInTheDocument()
  expect(within(drawer).getByRole('region', { name: 'Built-in' })).toBeInTheDocument()
})

test('should search the templates when there are many', async () => {
  const names = ['Arms', 'Back', 'Chest', 'Core', 'Glutes', 'Legs', 'Push', 'Pull']
  await db.templates.bulkAdd(names.map((name) => ({ id: name, name, isDefault: false, archived: false, exercises: [], updatedAt: 1 })))
  renderWorkoutTab()
  const drawer = await openDrawer('From a template')
  await userEvent.type(within(drawer).getByRole('searchbox', { name: 'Search templates' }), 'pu')
  expect(within(drawer).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['Start Pull', 'Start Push'])
  await userEvent.type(within(drawer).getByRole('searchbox', { name: 'Search templates' }), 'zz')
  expect(within(drawer).getByText('No template matches “puzz”.')).toBeInTheDocument()
})

test('should have no search field for a short list of templates', async () => {
  await seedTemplate()
  renderWorkoutTab()
  const drawer = await openDrawer('From a template')
  expect(within(drawer).queryByRole('searchbox')).not.toBeInTheDocument()
})

test('should lead from the template drawer to the Templates tab', async () => {
  await seedTemplate()
  renderWorkoutTab()
  const drawer = await openDrawer('From a template')
  await userEvent.click(within(drawer).getByRole('link', { name: 'Edit templates' }))
  expect(await screen.findByRole('button', { name: 'New template' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog', { name: 'From a template' })).not.toBeInTheDocument()
})

test('should say so and offer Start with help when there is no template or workout yet', async () => {
  renderWorkoutTab()
  const drawer = await openDrawer('Repeat a past workout')
  expect(within(drawer).getByText('No finished workouts yet. Start with help builds your first one.')).toBeInTheDocument()
  await userEvent.click(within(drawer).getByRole('button', { name: 'Start with help' }))
  expect(await screen.findByRole('heading', { name: 'What do you want to train?' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog', { name: 'Repeat a past workout' })).not.toBeInTheDocument()
})

test('should close a drawer with Escape and leave the start view as it was', async () => {
  await seedTemplate()
  renderWorkoutTab()
  await openDrawer('From a template')
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog', { name: 'From a template' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Empty workout' })).toBeInTheDocument()
  expect(await db.sessions.count()).toBe(0)
})

test('should slide to Templates when the start view is swiped left', async () => {
  renderWorkoutTab()
  const empty = await screen.findByRole('button', { name: 'Empty workout' })
  touchDrag(empty, { x: 300, y: 200 }, { x: 120, y: 204 })
  expect(await screen.findByRole('button', { name: 'New template' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Templates' })).toHaveAttribute('aria-current', 'page')
})

test('should explain how the app works before the first workout', async () => {
  localStorage.clear()
  renderWorkoutTab()
  expect(await screen.findByRole('region', { name: 'How GetStrong works' })).toBeInTheDocument()
})

test('should hide the how it works guide once dismissed', async () => {
  localStorage.clear()
  renderWorkoutTab()
  await userEvent.click(await screen.findByRole('button', { name: 'Hide guide' }))
  expect(screen.queryByRole('region', { name: 'How GetStrong works' })).not.toBeInTheDocument()
})

test('should mark popular templates from community stats', async () => {
  await db.exercises.add({
    id: 'Barbell_Squat', name: 'Barbell Squat', group: 'legs', equipment: 'barbell', primaryMuscles: [], secondaryMuscles: [],
    instructions: [], setType: 'weight_reps', isCustom: false, archived: false,
  })
  await db.templates.add({ id: 'default-leg-day', name: 'Leg Day', exercises: [], isDefault: true, archived: false, updatedAt: 1 })
  await db.settings.put({
    key: 'communityStats',
    value: { fetchedAt: Date.now(), exercises: [{ id: 'Barbell_Squat', rank: 1 }], templates: [{ id: 'default-leg-day', rank: 1 }] },
  })
  renderWorkoutTab()
  const drawer = await openDrawer('From a template')
  expect(await within(drawer).findByText('Popular')).toBeInTheDocument()
})

const DAY_MS = 86_400_000

/** A finished workout from the seeded template, started the given number of days ago. */
async function seedFinishedWorkout(daysAgo: number, name?: string): Promise<string> {
  const startedAt = Date.now() - daysAgo * DAY_MS
  const session = await startSession(db, { templateId: 'push', now: startedAt })
  if (name) await db.sessions.update(session.id, { name, templateId: undefined })
  const sets = await db.sets.where('sessionId').equals(session.id).toArray()
  for (const set of sets) await toggleSetDone(db, set.id)
  await finishSession(db, session.id, startedAt + 30 * 60_000)
  return session.id
}

test('should list past workouts newest first, with their day and exercise count', async () => {
  await seedTemplate()
  await seedFinishedWorkout(20, 'Oldest')
  await seedFinishedWorkout(9, 'Third')
  await seedFinishedWorkout(3, 'Second')
  await seedFinishedWorkout(1, 'Latest')
  renderWorkoutTab()
  expect(await screen.findByRole('button', { name: 'Repeat a past workout' })).toHaveTextContent('4 workouts')
  const drawer = await openDrawer('Repeat a past workout')
  const rows = within(drawer).getAllByRole('listitem')
  expect(rows.map((row) => row.textContent)).toEqual([
    expect.stringMatching(/^LatestYesterday · 1 exercise$/),
    expect.stringMatching(/^Second3 days ago · 1 exercise$/),
    expect.stringMatching(/^Third/),
    expect.stringMatching(/^Oldest/),
  ])
  expect(within(drawer).getByRole('link', { name: 'Open History' })).toHaveAttribute('href', '/history')
})

test('should start a copy of a past workout when its row is tapped', async () => {
  await seedTemplate()
  await seedFinishedWorkout(1, 'Morning Run')
  renderWorkoutTab()
  const drawer = await openDrawer('Repeat a past workout')
  await userEvent.click(within(drawer).getByRole('button', { name: 'Repeat Morning Run' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  const open = (await db.sessions.toArray()).filter((session) => session.endedAt === undefined)
  expect(open.map((session) => session.name)).toEqual(['Morning Run'])
  expect(await db.sessionExercises.where('sessionId').equals(open[0].id).count()).toBe(1)
})

function addTemplates(templates: { id: string; name: string; isDefault?: boolean }[]) {
  return db.templates.bulkAdd(templates.map(({ id, name, isDefault = false }) => ({ id, name, isDefault, archived: false, exercises: [], updatedAt: 1 })))
}

function rowLabels(section: HTMLElement) {
  return within(section).getAllByRole('listitem').map((row) => within(row).getByRole('button').getAttribute('aria-label'))
}

test('should list templates and recent workouts under the four ways to start', async () => {
  await seedTemplate()
  await seedFinishedWorkout(1, 'Latest')
  renderWorkoutTab()
  const templates = await screen.findByRole('region', { name: 'Templates' })
  const recent = screen.getByRole('region', { name: 'Recent workouts' })
  const lastChoice = screen.getByRole('button', { name: 'Repeat a past workout' })
  expect(lastChoice.compareDocumentPosition(templates) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(templates.compareDocumentPosition(recent) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(within(templates).getByRole('button', { name: 'Start Push Day' })).toHaveTextContent('Push Day1 exercise')
  expect(within(recent).getByRole('button', { name: 'Repeat Latest' })).toHaveTextContent('LatestYesterday · 1 exercise')
})

test('should list three templates: your own by last use, then built-in ones to fill', async () => {
  await seedTemplate()
  await addTemplates([
    { id: 'pull', name: 'Pull Day' },
    { id: 'built-in-a', name: 'Built-in A', isDefault: true },
    { id: 'built-in-b', name: 'Built-in B', isDefault: true },
  ])
  await finishSession(db, (await startSession(db, { templateId: 'pull', now: Date.now() - DAY_MS })).id)
  renderWorkoutTab()
  expect(rowLabels(await screen.findByRole('region', { name: 'Templates' }))).toEqual(['Start Pull Day', 'Start Push Day', 'Start Built-in A'])
})

test('should fill the template list with popular built-in templates first', async () => {
  await addTemplates(['a', 'b', 'c', 'default-leg-day'].map((id) => ({ id, name: `Built-in ${id}`, isDefault: true })))
  await db.settings.put({ key: 'communityStats', value: { fetchedAt: Date.now(), exercises: [], templates: [{ id: 'default-leg-day', rank: 1 }] } })
  renderWorkoutTab()
  const templates = await screen.findByRole('region', { name: 'Templates' })
  expect(rowLabels(templates)).toEqual(['Start Built-in default-leg-day', 'Start Built-in a', 'Start Built-in b'])
  expect(within(within(templates).getAllByRole('listitem')[0]).getByText('Popular')).toBeInTheDocument()
})

test('should list the three latest workouts, newest first', async () => {
  await seedTemplate()
  await seedFinishedWorkout(20, 'Oldest')
  await seedFinishedWorkout(9, 'Third')
  await seedFinishedWorkout(3, 'Second')
  await seedFinishedWorkout(1, 'Latest')
  renderWorkoutTab()
  expect(rowLabels(await screen.findByRole('region', { name: 'Recent workouts' }))).toEqual(['Repeat Latest', 'Repeat Second', 'Repeat Third'])
})

test('should start the template workout when its row on the page is tapped, with no warm-up question', async () => {
  await seedTemplate()
  renderWorkoutTab()
  await userEvent.click(within(await screen.findByRole('region', { name: 'Templates' })).getByRole('button', { name: 'Start Push Day' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect((await db.sessions.toArray()).map((session) => session.name)).toEqual(['Push Day'])
  expect(screen.queryByRole('heading', { name: 'How do you want to warm up?' })).not.toBeInTheDocument()
})

test('should start a copy of a past workout when its row on the page is tapped', async () => {
  await seedTemplate()
  await seedFinishedWorkout(1, 'Morning Run')
  renderWorkoutTab()
  await userEvent.click(within(await screen.findByRole('region', { name: 'Recent workouts' })).getByRole('button', { name: 'Repeat Morning Run' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  const open = (await db.sessions.toArray()).filter((session) => session.endedAt === undefined)
  expect(open.map((session) => session.name)).toEqual(['Morning Run'])
})

test('should open the matching drawer from See all', async () => {
  await seedTemplate()
  await seedFinishedWorkout(1, 'Latest')
  renderWorkoutTab()
  await userEvent.click(await screen.findByRole('button', { name: 'See all templates' }))
  expect(await screen.findByRole('dialog', { name: 'From a template' })).toBeInTheDocument()
  await userEvent.keyboard('{Escape}')
  await userEvent.click(screen.getByRole('button', { name: 'See all past workouts' }))
  expect(await screen.findByRole('dialog', { name: 'Repeat a past workout' })).toBeInTheDocument()
})

test('should leave out a list with nothing in it', async () => {
  await seedTemplate()
  renderWorkoutTab()
  expect(await screen.findByRole('region', { name: 'Templates' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Recent workouts' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'See all past workouts' })).not.toBeInTheDocument()
})

test('should slide to Templates when a row in a list is swiped left', async () => {
  await seedTemplate()
  renderWorkoutTab()
  const row = await screen.findByRole('button', { name: 'Start Push Day' })
  touchDrag(row, { x: 300, y: 500 }, { x: 120, y: 504 })
  expect(await screen.findByRole('button', { name: 'New template' })).toBeInTheDocument()
  expect(await db.sessions.count()).toBe(0)
})
