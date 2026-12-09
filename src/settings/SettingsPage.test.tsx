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

test('unit toggle persists and a theme swatch applies the theme', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <App />
    </MemoryRouter>,
  )

  await user.click(await screen.findByRole('button', { name: 'lb' }))
  await waitFor(async () => expect(await getSetting(db, 'unit', 'kg')).toBe('lb'))
  await waitFor(() => expect(screen.getByRole('button', { name: 'lb' })).toHaveAttribute('aria-pressed', 'true'))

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
