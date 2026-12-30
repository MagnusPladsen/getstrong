import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import { getSetting } from './settings-repo'

beforeEach(async () => {
  await db.settings.clear()
  localStorage.clear()
})

test('unit select persists and a theme swatch applies the theme', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <App />
    </MemoryRouter>,
  )

  await user.selectOptions(await screen.findByRole('combobox', { name: /Weight unit/ }), 'lb')
  await waitFor(async () => expect(await getSetting(db, 'unit', 'kg')).toBe('lb'))
  await waitFor(() => expect(screen.getByRole('combobox', { name: /Weight unit/ })).toHaveValue('lb'))

  const ember = screen.getByRole('button', { name: 'Ember' })
  await user.click(ember)
  expect(ember).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: 'Volt' })).toHaveAttribute('aria-pressed', 'false')
})

test('shows a readable error when the export fails', async () => {
  const user = userEvent.setup()
  vi.spyOn(db, 'transaction').mockRejectedValueOnce(new Error('boom'))
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <App />
    </MemoryRouter>,
  )
  await user.click(await screen.findByRole('button', { name: 'Export backup' }))
  expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't export the backup")
})

test('should turn RPE tracking on with its switch', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <App />
    </MemoryRouter>,
  )
  await user.click(await screen.findByRole('switch', { name: 'Track RPE' }))
  await waitFor(async () => expect(await getSetting(db, 'showRpe', false)).toBe(true))
})

test('should import a Strong CSV and report how many workouts were added', async () => {
  const user = userEvent.setup()
  await Promise.all([db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear()])
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <App />
    </MemoryRouter>,
  )
  const csv = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n2024-01-15 08:30:00,Push,45m,Mystery Press,1,50,8,0,0,,,\n'
  await user.upload(await screen.findByLabelText('Choose Strong CSV'), new File([csv], 'strong.csv', { type: 'text/csv' }))
  await user.selectOptions(await screen.findByRole('combobox', { name: 'Mystery Press' }), 'new')
  await user.click(screen.getByRole('button', { name: 'Import' }))
  expect(await screen.findByText('1 workout added')).toBeInTheDocument()
})

test('should link to What’s new, Help and feedback, with the theme picker above the language list', async () => {
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <App />
    </MemoryRouter>,
  )
  const help = await screen.findByRole('link', { name: /What’s new/ })
  expect(help).toHaveAttribute('href', '/whats-new')
  expect(screen.getByRole('link', { name: /Send feedback/ })).toHaveAttribute('href', '/feedback')
  const theme = screen.getByRole('button', { name: 'Cute pink' })
  const language = screen.getByRole('radio', { name: 'Polski' })
  expect(theme.compareDocumentPosition(language) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Theme and language' })).toHaveAttribute('href', '#settings-appearance')
})
