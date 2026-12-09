import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from './App'

test('should show five tabs and mark Start active on the start page', () => {
  render(
    <MemoryRouter initialEntries={['/workout']}>
      <App />
    </MemoryRouter>,
  )
  for (const label of ['Workout', 'History', 'Exercises', 'Progress', 'Profile'])
    expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Workout' })).toHaveAttribute('aria-current', 'page')
})

test('should show not found with a way back for an unknown address', async () => {
  render(
    <MemoryRouter initialEntries={['/no-such-page']}>
      <App />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('link', { name: 'Go to Workout' })).toHaveAttribute('href', '/')
})

test('should link back to the library when an exercise does not exist', async () => {
  render(
    <MemoryRouter initialEntries={['/exercises/nope']}>
      <App />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('link', { name: 'Back to exercises' })).toHaveAttribute('href', '/exercises')
})
