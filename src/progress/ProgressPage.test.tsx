import userEvent from '@testing-library/user-event'
import { render, screen, waitFor, within } from '@testing-library/react'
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
  localStorage.clear()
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

/** Finishes one bench workout that started `daysAgo` days ago. */
async function logBench(weightKg: number, daysAgo = 0, setCount = 1) {
  const startedAt = Date.now() - daysAgo * 86_400_000 - 3_600_000
  const session = await startSession(db, { now: startedAt })
  await addExerciseToSession(db, session.id, bench.id, { sets: setCount, warmupSets: 0 })
  for (const set of (await getSessionDetail(db, session.id)).exercises[0].sets) {
    await updateSet(db, set.id, { weightKg, reps: 5 })
    await toggleSetDone(db, set.id)
  }
  await finishSession(db, session.id, startedAt + 3_000_000)
}

test('should pin a lift from the exercises tab and show it first there and on the overview', async () => {
  await logBench(100)
  renderProgress()
  await userEvent.click(await screen.findByRole('tab', { name: 'Exercises' }))
  expect(screen.getByText(/Tap the pin on a lift below/)).toBeInTheDocument()
  await userEvent.click(await screen.findByRole('button', { name: 'Pin Bench Press to overview' }))
  const pinned = await screen.findByRole('region', { name: 'Pinned lifts' })
  expect(await within(pinned).findByRole('link', { name: /Bench Press/ })).toHaveAttribute('href', '/exercises/bench')
  await userEvent.click(screen.getByRole('tab', { name: 'Overview' }))
  const lifts = await screen.findByRole('region', { name: 'Your lifts' })
  expect(within(lifts).getByRole('link', { name: /Bench Press/ })).toHaveAttribute('href', '/exercises/bench')
})

test('should lead the overview with this week against the weekly goal', async () => {
  await logBench(100, 0, 3)
  // A workout of one set does not count toward the goal, here or on Home and Profile.
  await logBench(100)
  renderProgress()
  const week = await screen.findByRole('region', { name: 'This week' })
  expect(week).toHaveTextContent('1 of 3')
  expect(week).toHaveTextContent('2 to go')
  expect(week).toHaveTextContent('Workouts with fewer than 3 completed sets do not count toward your goal.')
})

test('should not explain short workouts when every workout this week counts', async () => {
  await logBench(100, 0, 3)
  renderProgress()
  const week = await screen.findByRole('region', { name: 'This week' })
  expect(week).toHaveTextContent('1 of 3')
  expect(week).not.toHaveTextContent(/fewer than 3/)
})

test('should explain what is coming instead of charting the first two workouts', async () => {
  await logBench(100, 1)
  await logBench(100)
  renderProgress()
  expect(await screen.findByText('2 workouts logged. Good start.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Start a workout' })).toHaveAttribute('href', '/workout')
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(screen.queryByRole('group', { name: 'Time range' })).not.toBeInTheDocument()
  expect(document.body).not.toHaveTextContent('%')
})

test('should show the period against the one before, with one chart and each lift one tap from its charts', async () => {
  await logBench(90, 30)
  await logBench(95, 9)
  await logBench(100, 2)
  renderProgress()
  expect(await screen.findByRole('button', { name: '4 weeks' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('heading', { name: '1 more workout than the period before' })).toBeInTheDocument()
  expect(document.querySelectorAll('svg[role="img"]')).toHaveLength(1)
  expect(screen.getByRole('img', { name: /^Workouts per week/ })).toHaveTextContent('Goal 3 a week')
  const lift = within(screen.getByRole('region', { name: 'Lifts you train most' })).getByRole('link', { name: /Bench Press/ })
  expect(lift).toHaveAttribute('href', '/exercises/bench')
  expect(lift).toHaveTextContent('116.7 kg')
  expect(lift).toHaveTextContent('+11.7 kg')
})

test('should switch what the one chart shows from the three period numbers', async () => {
  await logBench(90, 30)
  await logBench(95, 9)
  await logBench(100, 2)
  renderProgress()
  await userEvent.click(await screen.findByRole('button', { name: /^Volume/ }))
  expect(screen.getByRole('button', { name: /^Volume/ })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('img', { name: /^Volume lifted per week/ })).toBeInTheDocument()
  expect(screen.queryByRole('img', { name: /^Workouts per week/ })).not.toBeInTheDocument()
})

test('should remember the range picked last', async () => {
  await logBench(90, 30)
  await logBench(95, 9)
  await logBench(100, 2)
  const first = renderProgress()
  await userEvent.click(await screen.findByRole('button', { name: '3 months' }))
  expect(screen.getByText(/against the 3 months before/)).toBeInTheDocument()
  first.unmount()
  renderProgress()
  expect(await screen.findByRole('button', { name: '3 months' })).toHaveAttribute('aria-pressed', 'true')
})

test('should keep all-time totals on the overview', async () => {
  await logBench(100)
  renderProgress()
  expect(await screen.findByRole('link', { name: /Lifted all time/ })).toHaveAttribute('href', '/profile/lifted')
  expect(screen.getByRole('link', { name: /Records all time/ })).toHaveAttribute('href', '/profile/records')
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
