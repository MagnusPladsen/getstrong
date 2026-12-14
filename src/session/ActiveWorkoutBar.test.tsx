import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { addExerciseToSession, startSession, toggleSetDone } from './session-repo'

const bench: Exercise = {
  id: 'bench', name: 'Bench Press', group: 'chest', equipment: 'barbell', primaryMuscles: [], secondaryMuscles: [], instructions: [],
  setType: 'weight_reps', isCustom: false, archived: false,
}

beforeEach(async () => {
  await Promise.all([db.exercises.clear(), db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear(), db.settings.clear()])
  await db.exercises.add(bench)
})

function renderAt(...paths: string[]) {
  render(<MemoryRouter initialEntries={paths}><App /></MemoryRouter>)
}

async function startBenchWorkout() {
  const session = await startSession(db, {})
  const sessionExercise = await addExerciseToSession(db, session.id, bench.id, { sets: 3, warmupSets: 1 })
  const firstWorkingSet = (await db.sets.where('sessionExerciseId').equals(sessionExercise.id).sortBy('order')).find((set) => set.kind !== 'warmup')
  if (firstWorkingSet) await toggleSetDone(db, firstWorkingSet.id)
}

// Runs first: Home only resumes an open workout on the first Home visit after the app starts.
test('should resume on launch and minimize back to Home without bouncing into the workout again', async () => {
  const user = userEvent.setup()
  await startBenchWorkout()
  renderAt('/')
  await user.click(await screen.findByRole('button', { name: 'Minimize workout' }))
  expect(await screen.findByRole('link', { name: /Open workout/ })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
})

test('should minimize when swiping down on the workout toolbar', async () => {
  await startBenchWorkout()
  renderAt('/progress', '/workout')
  const toolbar = (await screen.findByRole('button', { name: 'Minimize workout' })).parentElement as HTMLElement
  fireEvent.touchStart(toolbar, { touches: [{ clientX: 100, clientY: 100 }] })
  fireEvent.touchEnd(toolbar, { changedTouches: [{ clientX: 105, clientY: 180 }] })
  expect(await screen.findByRole('link', { name: /Open workout/ })).toBeInTheDocument()
})

test('should keep the bar on the finish screen of an earlier workout', async () => {
  await startBenchWorkout()
  renderAt('/done/earlier-workout')
  expect(await screen.findByRole('link', { name: /Open workout/ })).toBeInTheDocument()
})

test('should show the open workout with working-set progress on other pages', async () => {
  await startBenchWorkout()
  renderAt('/exercises')
  expect(await screen.findByRole('link', { name: 'Open workout: Workout, 1 of 2 sets' })).toHaveAttribute('href', '/workout')
})

test('should hide the bar on the workout itself', async () => {
  await startBenchWorkout()
  renderAt('/workout')
  await screen.findByRole('button', { name: 'Minimize workout' })
  expect(screen.queryByRole('link', { name: /Open workout/ })).not.toBeInTheDocument()
})

test('should hide the bar when no workout is open', async () => {
  renderAt('/exercises')
  await screen.findByRole('navigation', { name: 'Main' })
  await waitFor(() => expect(screen.queryByRole('link', { name: /Open workout/ })).not.toBeInTheDocument())
})

test('should go back to the previous page when minimizing, with the bar showing', async () => {
  const user = userEvent.setup()
  await startBenchWorkout()
  renderAt('/progress', '/workout')
  await user.click(await screen.findByRole('button', { name: 'Minimize workout' }))
  expect(await screen.findByRole('link', { name: /Open workout/ })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Progress' })).toHaveAttribute('aria-current', 'page')
})

test('should go Home when minimizing a workout opened directly', async () => {
  const user = userEvent.setup()
  await startBenchWorkout()
  renderAt('/workout')
  await user.click(await screen.findByRole('button', { name: 'Minimize workout' }))
  expect(await screen.findByRole('link', { name: /Open workout/ })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
})
