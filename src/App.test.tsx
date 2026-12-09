import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from './App'

test('should show five tabs and mark Start active on the start page', () => {
  render(
    <MemoryRouter initialEntries={['/workout']}>
      <App />
    </MemoryRouter>,
  )
  for (const label of ['Start', 'History', 'Exercises', 'Progress', 'Profile'])
    expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Start' })).toHaveAttribute('aria-current', 'page')
})
