import { render, screen } from '@testing-library/react'
import { Users } from 'lucide-react'
import { MemoryRouter } from 'react-router'
import { SignInPrompt } from './SignInPrompt'

test('should show the sentence and one Sign in button that leads to Settings', () => {
  render(
    <MemoryRouter>
      <SignInPrompt icon={Users} text="{link} to add friends and see what they train." />
    </MemoryRouter>,
  )
  expect(screen.getByText(/to add friends and see what they train\./)).toHaveTextContent('Sign in to add friends and see what they train.')
  const links = screen.getAllByRole('link', { name: 'Sign in' })
  expect(links).toHaveLength(1)
  expect(links[0]).toHaveAttribute('href', '/settings')
  expect(links[0]).toHaveClass('min-h-12', 'bg-primary')
})
