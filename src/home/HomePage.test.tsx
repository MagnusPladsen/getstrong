import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'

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

test('should guide a brand-new user instead of showing what is new', async () => {
  localStorage.clear()
  renderHome()
  expect(await screen.findByRole('region', { name: 'How GetStrong works' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /^New:/ })).not.toBeInTheDocument()
})

test('should show what is new once a workout is finished', async () => {
  localStorage.clear()
  await db.sessions.add({ id: 'done', name: 'Workout', startedAt: 1_000, endedAt: 2_000, comment: '' })
  renderHome()
  expect(await screen.findByRole('link', { name: /^New:/ })).toBeInTheDocument()
})

test('should leave resuming a running workout to the workout bar', async () => {
  await db.sessions.add({ id: 'running', name: 'Push Day', startedAt: Date.now(), comment: '' })
  renderHome()
  expect(await screen.findByRole('link', { name: /Open workout: Push Day/ })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Start workout' })).not.toBeInTheDocument()
  expect(screen.queryByText('Workout in progress')).not.toBeInTheDocument()
})
