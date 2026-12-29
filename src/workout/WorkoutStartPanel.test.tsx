import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import { finishSession, startSession, toggleSetDone } from '@/session/session-repo'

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
    <MemoryRouter initialEntries={['/workout']}>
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
  expect(screen.getByRole('link', { name: 'Resume workout' })).toHaveAttribute('aria-current', 'page')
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
  render(
    <MemoryRouter initialEntries={['/workout']}>
      <App />
    </MemoryRouter>,
  )

  expect(await screen.findByText('Popular')).toBeInTheDocument()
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

test('should list the three latest workouts, newest first, each linking to its details', async () => {
  await seedTemplate()
  await seedFinishedWorkout(20, 'Oldest')
  await seedFinishedWorkout(9, 'Third')
  await seedFinishedWorkout(3, 'Second')
  const latestId = await seedFinishedWorkout(1, 'Latest')
  renderHome()
  const recent = await screen.findByRole('region', { name: 'Recent workouts' })
  const rows = within(recent).getAllByRole('listitem')
  expect(rows.map((row) => within(row).getByRole('link').textContent)).toEqual([
    expect.stringMatching(/^LatestYesterday · 1 exercise$/),
    expect.stringMatching(/^Second3 days ago · 1 exercise$/),
    expect.stringMatching(/^Third/),
  ])
  expect(within(rows[0]).getByRole('link')).toHaveAttribute('href', `/history/${latestId}`)
  expect(within(recent).getByRole('link', { name: 'History' })).toHaveAttribute('href', '/history')
})

test('should start a copy of a recent workout when Repeat is tapped', async () => {
  await seedTemplate()
  await seedFinishedWorkout(1, 'Morning Run')
  renderHome()
  await userEvent.click(await screen.findByRole('button', { name: 'Repeat Morning Run' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  const open = (await db.sessions.toArray()).filter((session) => session.endedAt === undefined)
  expect(open.map((session) => session.name)).toEqual(['Morning Run'])
  expect(await db.sessionExercises.where('sessionId').equals(open[0].id).count()).toBe(1)
})

test('should not show recent workouts before any workout is finished', async () => {
  await seedTemplate()
  renderHome()
  await screen.findByRole('button', { name: 'Start empty workout' })
  expect(screen.queryByRole('region', { name: 'Recent workouts' })).not.toBeInTheDocument()
})
