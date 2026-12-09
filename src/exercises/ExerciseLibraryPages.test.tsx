import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'

const pushPress: Exercise = {
  id: 'push-press',
  name: 'Push Press',
  group: 'shoulders',
  equipment: 'barbell',
  primaryMuscles: ['shoulders'],
  secondaryMuscles: ['triceps'],
  instructions: [],
  setType: 'weight_reps',
  isCustom: false,
  archived: false,
}
const curl: Exercise = {
  ...pushPress,
  id: 'curl',
  name: 'Cable Curl',
  group: 'arms',
  equipment: 'cable',
  primaryMuscles: ['biceps'],
  secondaryMuscles: [],
  instructions: ['Curl the handle up.'],
  isCustom: true,
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await db.exercises.clear()
  await db.exercises.bulkAdd([pushPress, curl])
  await db.settings.clear()
})

test('list filters by search text and shows an empty state', async () => {
  const user = userEvent.setup()
  renderAt('/exercises')
  expect(await screen.findByRole('link', { name: /Push Press/ })).toHaveAttribute(
    'href',
    '/exercises/push-press',
  )
  await user.type(screen.getByRole('searchbox', { name: 'Search exercises' }), 'zzz')
  expect(await screen.findByText('No exercises found')).toBeInTheDocument()
  await user.clear(screen.getByRole('searchbox', { name: 'Search exercises' }))
  await user.click(screen.getByRole('button', { name: 'Arms' }))
  expect(await screen.findByRole('link', { name: /Cable Curl/ })).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByRole('link', { name: /Push Press/ })).not.toBeInTheDocument())
})

test('detail omits "How to" when there are no instructions and hides Edit for seeded exercises', async () => {
  renderAt('/exercises/push-press')
  expect(await screen.findByRole('heading', { name: 'Push Press' })).toBeInTheDocument()
  expect(screen.queryByText('How to')).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
})

test('should mark only custom exercises as Custom in the list', async () => {
  renderAt('/exercises')
  expect(within(await screen.findByRole('link', { name: /Cable Curl/ })).getByText('Custom')).toBeInTheDocument()
  expect(within(screen.getByRole('link', { name: /Push Press/ })).queryByText('Custom')).not.toBeInTheDocument()
})

test('should mark a custom exercise as Custom on its detail page', async () => {
  renderAt('/exercises/curl')
  expect(await screen.findByText('Custom')).toBeInTheDocument()
})

test('should reveal the start and end figure when View figure is pressed', async () => {
  await db.exercises.add({ ...pushPress, id: 'Barbell_Squat', name: 'Barbell Squat' })
  const user = userEvent.setup()
  renderAt('/exercises/Barbell_Squat')
  await user.click(await screen.findByRole('button', { name: 'View figure' }))
  expect(screen.getByRole('img', { name: 'Barbell Squat: start and end position' })).toHaveAttribute('src', '/exercise-figures/Barbell_Squat.svg')
})

test('should recommend a spotter for the barbell bench press', async () => {
  await db.exercises.add({ ...pushPress, id: 'Barbell_Bench_Press_-_Medium_Grip', name: 'Barbell Bench Press' })
  renderAt('/exercises/Barbell_Bench_Press_-_Medium_Grip')
  const recommended = await screen.findByRole('region', { name: 'Recommended' })
  expect(within(recommended).getByText('Use a spotter')).toBeInTheDocument()
})

test('should flag an advanced exercise as for experienced lifters', async () => {
  await db.exercises.add({ ...pushPress, id: 'Good_Morning', name: 'Good Morning' })
  renderAt('/exercises/Good_Morning')
  expect(await screen.findByText('For experienced lifters.')).toBeInTheDocument()
})

test('should not show recommendations when an exercise has none', async () => {
  renderAt('/exercises/push-press')
  await screen.findByRole('heading', { name: 'Push Press' })
  expect(screen.queryByRole('region', { name: 'Recommended' })).not.toBeInTheDocument()
})

test('should not offer a figure for a custom exercise', async () => {
  renderAt('/exercises/curl')
  await screen.findByText('Curl the handle up.')
  expect(screen.queryByRole('button', { name: 'View figure' })).not.toBeInTheDocument()
})

test('detail shows instructions and Edit for custom exercises', async () => {
  renderAt('/exercises/curl')
  expect(await screen.findByText('Curl the handle up.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/exercises/curl/edit')
})

test('typing a sticky note on the detail page and blurring persists it for the next render', async () => {
  await db.stickyNotes.clear()
  const user = userEvent.setup()
  const first = renderAt('/exercises/push-press')
  const field = await screen.findByRole('textbox', { name: 'Sticky note' })
  expect(screen.getByText('Shows every time you do this exercise')).toBeInTheDocument()
  await user.type(field, 'drive through heels')
  await user.tab()
  await waitFor(async () => expect((await db.stickyNotes.get('push-press'))?.text).toBe('drive through heels'))
  first.unmount()

  renderAt('/exercises/push-press')
  expect(await screen.findByRole('textbox', { name: 'Sticky note' })).toHaveValue('drive through heels')
})

function GoToCurl() {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate('/exercises/curl')}>
      Go to curl
    </button>
  )
}

test('a sticky note draft does not carry over to the next exercise', async () => {
  await db.stickyNotes.clear()
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/exercises/push-press']}>
      <App />
      <GoToCurl />
    </MemoryRouter>,
  )
  await user.type(await screen.findByRole('textbox', { name: 'Sticky note' }), '   ')
  await user.click(screen.getByRole('button', { name: 'Go to curl' }))
  expect(await screen.findByRole('heading', { name: 'Cable Curl' })).toBeInTheDocument()
  expect(await screen.findByRole('textbox', { name: 'Sticky note' })).toHaveValue('')
})

test('should move a starred exercise into the favourites section', async () => {
  const user = userEvent.setup()
  renderAt('/exercises')
  await user.click(await screen.findByRole('button', { name: 'Favourite Push Press' }))
  const favourites = await screen.findByRole('region', { name: 'Favourites' })
  expect(within(favourites).getByRole('link', { name: /Push Press/ })).toBeInTheDocument()
})

test('should list past workouts newest first and reveal older ones on request', async () => {
  await Promise.all([db.sessions.clear(), db.sets.clear()])
  const days = [1, 2, 3, 4, 5, 6]
  await db.sessions.bulkAdd(
    days.map((day) => ({ id: `s${day}`, name: `Workout ${day}`, startedAt: new Date(2026, 10, day).getTime(), endedAt: 1, comment: '' })),
  )
  await db.sets.bulkAdd(
    days.map((day) => ({
      id: `set${day}`,
      sessionId: `s${day}`,
      sessionExerciseId: `row${day}`,
      exerciseId: 'push-press',
      order: 0,
      weightKg: 50 + day,
      reps: 5,
      done: true,
    })),
  )
  renderAt('/exercises/push-press')

  const history = await screen.findByRole('region', { name: 'History' })
  const links = within(history).getAllByRole('link')
  expect(links).toHaveLength(5)
  expect(links[0]).toHaveTextContent('Workout 6')
  expect(links[0]).toHaveTextContent('56 × 5')
  await userEvent.click(within(history).getByRole('button', { name: 'Show 1 older workout' }))
  expect(within(history).getAllByRole('link')).toHaveLength(6)
})

test('should show rep maxes estimated from the best logged set', async () => {
  await Promise.all([db.sessions.clear(), db.sets.clear()])
  await db.sessions.add({ id: 's1', name: 'Push', startedAt: 1, endedAt: 2, comment: '' })
  await db.sets.add({ id: 'set1', sessionId: 's1', sessionExerciseId: 'row1', exerciseId: 'push-press', order: 0, weightKg: 90, reps: 10, done: true })
  renderAt('/exercises/push-press')

  const section = await screen.findByRole('region', { name: 'Rep maxes' })
  expect(within(section).getByText('1 rep').nextSibling).toHaveTextContent('120')
  expect(within(section).getByText('10 reps').nextSibling).toHaveTextContent('90')
})

test('should show a History jump link and an empty history when the exercise was never logged', async () => {
  await Promise.all([db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear()])
  renderAt('/exercises/push-press')
  expect(await screen.findByRole('button', { name: 'History' })).toBeInTheDocument()
  expect(await screen.findByText('No workouts with this exercise yet.')).toBeInTheDocument()
})

test('should narrow Arms to a muscle when a subgroup chip is picked', async () => {
  const user = userEvent.setup()
  await db.exercises.add({ ...curl, id: 'pushdown', name: 'Triceps Pushdown', primaryMuscles: ['triceps'] })
  renderAt('/exercises')
  await user.click(await screen.findByRole('button', { name: 'Arms' }))
  await user.click(await screen.findByRole('button', { name: 'Triceps' }))
  expect(await screen.findByRole('link', { name: /Triceps Pushdown/ })).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByRole('link', { name: /Cable Curl/ })).not.toBeInTheDocument())
})
