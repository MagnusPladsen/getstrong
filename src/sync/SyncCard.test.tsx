import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import type { AuthState } from './use-auth'
import { SyncCard } from './SyncCard'

const auth = vi.hoisted(() => ({ state: { status: 'signedOut' } as AuthState }))

vi.mock('./use-auth', () => ({ useAuth: () => auth.state }))

function renderCard() {
  return render(
    <MemoryRouter>
      <SyncCard />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  auth.state = { status: 'signedOut' }
  localStorage.clear()
})

describe('SyncCard', () => {
  it('should invite a signed-out person to sign in from Settings', () => {
    renderCard()
    expect(screen.getByRole('link', { name: 'Sign in to sync' })).toHaveAttribute('href', '/settings')
  })

  it('should not show when already signed in', () => {
    auth.state = { status: 'signedIn', email: 'lifter@example.test', userId: 'u1' }
    const { container } = renderCard()
    expect(container).toBeEmptyDOMElement()
  })

  it('should not show when sign-in is unavailable in this build', () => {
    auth.state = { status: 'unavailable' }
    const { container } = renderCard()
    expect(container).toBeEmptyDOMElement()
  })

  it('should stay hidden after it is dismissed', async () => {
    const user = userEvent.setup()
    const { unmount } = renderCard()
    await user.click(screen.getByRole('button', { name: 'Hide sync tip' }))
    unmount()
    const { container } = renderCard()
    expect(container).toBeEmptyDOMElement()
  })
})
