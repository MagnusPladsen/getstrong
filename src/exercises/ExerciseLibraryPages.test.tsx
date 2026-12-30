import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { swipeRowLeft } from '@/test/touch-gestures'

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
  expect(await screen.findByText('No exercise matches “zzz”.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Create “zzz”' })).toHaveAttribute('href', '/exercises/new?name=zzz')
  await user.click(screen.getByRole('button', { name: 'Clear search and filters' }))
  expect(screen.getByRole('searchbox', { name: 'Search exercises' })).toHaveValue('')
  await user.click(screen.getByRole('button', { name: 'Arms' }))
  expect(await screen.findByRole('link', { name: /Cable Curl/ })).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByRole('link', { name: /Push Press/ })).not.toBeInTheDocument())
})

test('detail omits "How to do it" when there are no instructions and hides Edit for seeded exercises', async () => {
  renderAt('/exercises/push-press')
  expect(await screen.findByRole('heading', { name: 'Push Press' })).toBeInTheDocument()
  expect(screen.queryByText('How to do it')).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
})

test('should offer a labelled jump button for every main section of the detail page', async () => {
  renderAt('/exercises/curl')
  const jumpBar = await screen.findByRole('navigation', { name: 'Jump to' })
  const labels = within(jumpBar).getAllByRole('button').map((button) => button.textContent)
  expect(labels).toEqual(['How to do it', 'Muscles', 'Progress', 'Your history'])
})

test('should put how to do it before the muscles, the sticky note and the history', async () => {
  renderAt('/exercises/curl')
  const headings = (await screen.findAllByRole('heading', { level: 2 })).map((heading) => heading.textContent)
  await screen.findByRole('textbox', { name: 'Sticky note' })
  expect(headings.slice(0, 2)).toEqual(['How to do it', 'Muscles'])
  const howTo = screen.getByRole('region', { name: 'How to do it' })
  const muscles = screen.getByRole('region', { name: 'Muscles' })
  const note = screen.getByRole('textbox', { name: 'Sticky note' })
  expect(howTo.compareDocumentPosition(muscles) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(muscles.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})

test('should scroll to the section and mark its button when a jump button is pressed', async () => {
  const user = userEvent.setup()
  const scrollIntoView = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView
  renderAt('/exercises/curl')
  const jumpBar = await screen.findByRole('navigation', { name: 'Jump to' })
  expect(within(jumpBar).getByRole('button', { name: 'How to do it' })).toHaveAttribute('aria-current', 'true')
  await user.click(within(jumpBar).getByRole('button', { name: 'Your history' }))
  expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('exercise-history'))
  expect(within(jumpBar).getByRole('button', { name: 'Your history' })).toHaveAttribute('aria-current', 'true')
  expect(within(jumpBar).getByRole('button', { name: 'How to do it' })).not.toHaveAttribute('aria-current')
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

test('should show the start and end figure straight away, without a button to reveal it', async () => {
  await db.exercises.add({ ...pushPress, id: 'Barbell_Squat', name: 'Barbell Squat' })
  renderAt('/exercises/Barbell_Squat')
  expect(await screen.findByRole('img', { name: 'Barbell Squat: start and end position' })).toHaveAttribute('src', expect.stringMatching(/^\/exercise-figures\/Barbell_Squat\.svg\?v=[0-9a-f]{8}$/))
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
  expect(screen.queryByRole('img', { name: /start and end position/ })).not.toBeInTheDocument()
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
  expect(await screen.findByText('Note saved')).toBeInTheDocument()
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

  const history = await screen.findByRole('region', { name: 'Your history' })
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

test('should show a history jump button and an empty history when the exercise was never logged', async () => {
  await Promise.all([db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear()])
  renderAt('/exercises/push-press')
  expect(await screen.findByRole('button', { name: 'Your history' })).toBeInTheDocument()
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

test('should archive a swiped custom exercise and bring it back with Undo', async () => {
  const user = userEvent.setup()
  renderAt('/exercises')

  swipeRowLeft(await screen.findByRole('link', { name: /Cable Curl/ }), 260)
  expect(await screen.findByText('Cable Curl archived')).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByRole('link', { name: /Cable Curl/ })).not.toBeInTheDocument())
  expect((await db.exercises.get('curl'))?.archived).toBe(true)
  await user.click(screen.getByRole('button', { name: 'Undo' }))
  expect(await screen.findByRole('link', { name: /Cable Curl/ })).toBeInTheDocument()
})

test('should find an exercise despite a typo in the search', async () => {
  const user = userEvent.setup()
  renderAt('/exercises')
  await user.type(await screen.findByRole('searchbox', { name: 'Search exercises' }), 'cabel crl')
  expect(await screen.findByRole('link', { name: /Cable Curl/ })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Push Press/ })).not.toBeInTheDocument()
})

test('should list archived exercises under the list and restore one', async () => {
  const user = userEvent.setup()
  await db.exercises.update('curl', { archived: true })
  renderAt('/exercises')
  await user.click(await screen.findByText('Archived exercises (1)'))
  await user.click(screen.getByRole('button', { name: 'Restore Cable Curl' }))
  expect(await screen.findByText('Cable Curl is back in your list')).toBeInTheDocument()
  expect(await screen.findByRole('link', { name: /Cable Curl/ })).toBeInTheDocument()
  expect(screen.queryByText(/Archived exercises/)).not.toBeInTheDocument()
})

test('should favourite an exercise from its own page', async () => {
  const user = userEvent.setup()
  renderAt('/exercises/curl')
  const star = await screen.findByRole('button', { name: 'Favourite Cable Curl' })
  expect(star).toHaveAttribute('aria-pressed', 'false')
  await user.click(star)
  await waitFor(() => expect(star).toHaveAttribute('aria-pressed', 'true'))
})

test('should not archive a built-in exercise on a swipe', async () => {
  renderAt('/exercises')
  swipeRowLeft(await screen.findByRole('link', { name: /Push Press/ }), 260)
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect((await db.exercises.get('push-press'))?.archived).toBe(false)
  expect(screen.getByRole('link', { name: /Push Press/ })).toBeInTheDocument()
})

describe('the picture in a list row', () => {
  beforeEach(() => localStorage.removeItem('gs-picture-how-to-seen'))

  test('opens how-to without leaving the list, and the rest of the row opens the exercise page', async () => {
    const user = userEvent.setup()
    renderAt('/exercises')
    const picture = await screen.findByRole('button', { name: 'How to do Cable Curl' })
    const link = screen.getByRole('link', { name: /Cable Curl/ })
    expect(link).not.toContainElement(picture)
    await user.click(picture)
    const sheet = await screen.findByRole('dialog', { name: 'Cable Curl' })
    expect(within(sheet).getByText('Curl the handle up.')).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search exercises' })).toBeInTheDocument()
  })

  test('is a plain picture when the exercise has nothing to show, and the list has no add button', async () => {
    renderAt('/exercises')
    const link = await screen.findByRole('link', { name: /Push Press/ })
    expect(screen.queryByRole('button', { name: 'How to do Push Press' })).not.toBeInTheDocument()
    expect(link.closest('li')?.querySelector('[data-how-to]')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Add / })).not.toBeInTheDocument()
  })

  test('is explained once, until the hint is dismissed', async () => {
    const user = userEvent.setup()
    const { unmount } = renderAt('/exercises')
    await user.click(await screen.findByRole('button', { name: 'Tap a picture to see how it is done. Hide this tip' }))
    expect(screen.queryByRole('button', { name: /Tap a picture/ })).not.toBeInTheDocument()
    unmount()
    renderAt('/exercises')
    await screen.findByRole('link', { name: /Cable Curl/ })
    expect(screen.queryByRole('button', { name: /Tap a picture/ })).not.toBeInTheDocument()
  })
})
