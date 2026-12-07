import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from './App'

test('tab bar shows the five tabs and marks the active one', () => {
  render(
    <MemoryRouter initialEntries={['/workout']}>
      <App />
    </MemoryRouter>,
  )
  for (const label of ['Home', 'History', 'Workout', 'Exercises', 'Profile'])
    expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Workout' })).toHaveAttribute('aria-current', 'page')
})
