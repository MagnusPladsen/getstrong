import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from './App'

test('should show five tabs and mark Start active on the start page', () => {
  render(
    <MemoryRouter initialEntries={['/workout']}>
      <App />
    </MemoryRouter>,
  )
  for (const label of ['Home', 'Workout', 'Exercises', 'Progress', 'Profile'])
    expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Workout' })).toHaveAttribute('aria-current', 'page')
})

test('should show not found with a way back for an unknown address', async () => {
  render(
    <MemoryRouter initialEntries={['/no-such-page']}>
      <App />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('link', { name: 'Go to Home' })).toHaveAttribute('href', '/')
})

test('should link back to the library when an exercise does not exist', async () => {
  render(
    <MemoryRouter initialEntries={['/exercises/nope']}>
      <App />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('link', { name: 'Back to exercises' })).toHaveAttribute('href', '/exercises')
})

test('should cover the phone status bar area so scrolled text never shows behind the clock', () => {
  const { container } = render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )
  const cover = container.querySelector('[data-status-bar-cover]')
  expect(cover).toHaveClass('fixed', 'top-0', 'h-[env(safe-area-inset-top)]', 'bg-background', 'pointer-events-none')
  expect(cover).toHaveAttribute('aria-hidden', 'true')
})

test('should show a not found page as a message with one button back', async () => {
  render(
    <MemoryRouter initialEntries={['/no-such-page']}>
      <App />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Go to Home' })).toHaveClass('min-h-12', 'bg-secondary')
})
