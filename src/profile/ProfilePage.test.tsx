import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import ProfilePage from './ProfilePage'

test('should point to pages people look for on Profile that live under other tabs', async () => {
  render(
    <MemoryRouter>
      <ProfilePage />
    </MemoryRouter>,
  )
  const elsewhere = await screen.findByRole('navigation', { name: 'Elsewhere in the app' })
  expect(within(elsewhere).getByRole('link', { name: 'Progress' })).toHaveAttribute('href', '/progress')
  expect(within(elsewhere).getByRole('link', { name: 'History' })).toHaveAttribute('href', '/history')
  expect(within(elsewhere).getByRole('link', { name: 'Journal' })).toHaveAttribute('href', '/journal')
  expect(screen.queryByRole('region', { name: 'Totals' })).not.toBeInTheDocument()
})

test('should offer Settings as a labelled row, not only as the gear', async () => {
  render(
    <MemoryRouter>
      <ProfilePage />
    </MemoryRouter>,
  )
  const more = await screen.findByRole('navigation', { name: 'More' })
  expect(within(more).getByRole('link', { name: /Settings/ })).toHaveAttribute('href', '/settings')
  expect(within(more).getByText('Theme, language, units, account and backup')).toBeInTheDocument()
})
