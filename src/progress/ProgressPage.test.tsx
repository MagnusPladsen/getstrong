import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { addExerciseToSession, finishSession, getSessionDetail, startSession, toggleSetDone, updateSet } from '@/session/session-repo'
import { touchDrag } from '@/test/touch-gestures'
import ProgressPage from './ProgressPage'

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

function renderProgress() {
  return render(
    <MemoryRouter>
      <ProgressPage />
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await Promise.all([db.exercises.clear(), db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear(), db.settings.delete('pinnedLiftIds')])
  await db.exercises.add(bench)
})

test('should show one empty state with a start link when no workout is finished', async () => {
  renderProgress()
  expect(await screen.findByRole('link', { name: 'Start a workout' })).toHaveAttribute('href', '/workout')
})

test('should list trained exercises once a workout is finished', async () => {
  const session = await startSession(db, {})
  await addExerciseToSession(db, session.id, bench.id, { sets: 1, warmupSets: 0 })
  const set = (await getSessionDetail(db, session.id)).exercises[0].sets[0]
  await updateSet(db, set.id, { weightKg: 100, reps: 5 })
  await toggleSetDone(db, set.id)
  await finishSession(db, session.id)
  renderProgress()
  await userEvent.click(await screen.findByRole('tab', { name: 'Exercises' }))
  expect(await screen.findByRole('link', { name: /Bench Press/ })).toHaveAttribute('href', '/exercises/bench')
})

test('should open on the overview tab with the other tabs one tap away', async () => {
  renderProgress()
  expect(await screen.findByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')
})

test('should pin a lift to the overview from the exercises tab', async () => {
  const session = await startSession(db, {})
  await addExerciseToSession(db, session.id, bench.id, { sets: 1, warmupSets: 0 })
  const set = (await getSessionDetail(db, session.id)).exercises[0].sets[0]
  await updateSet(db, set.id, { weightKg: 100, reps: 5 })
  await toggleSetDone(db, set.id)
  await finishSession(db, session.id)
  renderProgress()
  await userEvent.click(await screen.findByRole('tab', { name: 'Exercises' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Pin Bench Press to overview' }))
  await userEvent.click(screen.getByRole('tab', { name: 'Overview' }))
  expect(await screen.findByText('Bench Press · est. 1RM')).toBeInTheDocument()
})

test('should show all-time totals and workouts per week on the overview', async () => {
  const session = await startSession(db, {})
  await addExerciseToSession(db, session.id, bench.id, { sets: 1, warmupSets: 0 })
  const set = (await getSessionDetail(db, session.id)).exercises[0].sets[0]
  await updateSet(db, set.id, { weightKg: 100, reps: 5 })
  await toggleSetDone(db, set.id)
  await finishSession(db, session.id)
  renderProgress()
  expect(await screen.findByRole('link', { name: /Lifted all time/ })).toHaveAttribute('href', '/profile/lifted')
  expect(screen.getByRole('link', { name: /Records/ })).toHaveAttribute('href', '/profile/records')
  expect(screen.getByRole('region', { name: 'Workouts per week' })).toBeInTheDocument()
})

test('should show one training chart and switch what it shows', async () => {
  const session = await startSession(db, {})
  await addExerciseToSession(db, session.id, bench.id, { sets: 1, warmupSets: 0 })
  const set = (await getSessionDetail(db, session.id)).exercises[0].sets[0]
  await updateSet(db, set.id, { weightKg: 100, reps: 5 })
  await toggleSetDone(db, set.id)
  await finishSession(db, session.id)
  renderProgress()
  expect(await screen.findByRole('region', { name: 'Workouts' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Volume lifted' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Volume' }))
  expect(screen.getByRole('region', { name: 'Volume lifted' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Volume' })).toHaveAttribute('aria-pressed', 'true')
})

test('should show the title and tabs before the workouts are read', () => {
  renderProgress()
  expect(screen.getByRole('heading', { name: 'Progress' })).toBeInTheDocument()
  expect(screen.getByRole('tab', { name: 'Exercises' })).toBeInTheDocument()
})

test('should offer to open the running workout instead of starting one', async () => {
  await startSession(db, {})
  renderProgress()
  expect(await screen.findByRole('link', { name: 'Open your workout' })).toHaveAttribute('href', '/workout')
})

test('should move between tabs with a sideways swipe', async () => {
  renderProgress()
  const panel = await screen.findByRole('tabpanel')

  touchDrag(panel, { x: 300, y: 300 }, { x: 120, y: 304 })
  await waitFor(() => expect(screen.getByRole('tab', { name: 'Exercises' })).toHaveAttribute('aria-selected', 'true'))
  touchDrag(panel, { x: 120, y: 300 }, { x: 300, y: 304 })
  await waitFor(() => expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true'))
  touchDrag(panel, { x: 120, y: 300 }, { x: 300, y: 304 })
  await new Promise((resolve) => setTimeout(resolve, 200))
  expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')
})
