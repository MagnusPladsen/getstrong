import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmHost } from '@/components/ConfirmHost'
import { answerConfirm } from '@/test/confirm-dialog'
import type { AuthState } from '@/sync/use-auth'
import AccountSection from './AccountSection'

const auth = vi.hoisted(() => ({
  state: { status: 'signedOut' } as AuthState,
  sendSignInLink: vi.fn(async () => undefined),
  signOut: vi.fn(async () => undefined),
  deleteAccountData: vi.fn(async () => undefined),
}))

vi.mock('@/sync/use-auth', () => ({
  useAuth: () => auth.state,
  sendSignInLink: auth.sendSignInLink,
  signOut: auth.signOut,
  deleteAccountData: auth.deleteAccountData,
}))

vi.mock('@/sync/use-sync', () => ({
  requestSync: vi.fn(),
  useSyncStatus: () => ({ isSyncing: false, lastSyncedAt: undefined }),
}))

function renderSection() {
  render(
    <>
      <AccountSection />
      <ConfirmHost />
    </>,
  )
  return userEvent.setup()
}

const signedIn: AuthState = { status: 'signedIn', email: 'lifter@example.test', userId: 'u1' }

beforeEach(() => {
  auth.state = { status: 'signedOut' }
  vi.clearAllMocks()
})

describe('AccountSection', () => {
  it('should render nothing when sign-in is unavailable', () => {
    auth.state = { status: 'unavailable' }
    const { container } = render(<AccountSection />)
    expect(container).toBeEmptyDOMElement()
  })

  it('should email a sign-in link when signed out', async () => {
    const user = renderSection()
    await user.type(screen.getByLabelText('Email'), 'lifter@example.test')
    await user.click(screen.getByRole('button', { name: 'Email me a sign-in link' }))
    expect(auth.sendSignInLink).toHaveBeenCalledWith('lifter@example.test')
  })

  it('should tell the person to check their email after sending the link', async () => {
    const user = renderSection()
    await user.type(screen.getByLabelText('Email'), 'lifter@example.test')
    await user.click(screen.getByRole('button', { name: 'Email me a sign-in link' }))
    expect(await screen.findByText('Check your email for the link.')).toBeInTheDocument()
  })

  it('should show the email and sync status when signed in', () => {
    auth.state = signedIn
    renderSection()
    expect(screen.getByText('Signed in as lifter@example.test')).toBeInTheDocument()
    expect(screen.getByText('Not synced yet')).toBeInTheDocument()
  })

  it('should only delete account data after confirming', async () => {
    auth.state = signedIn
    const user = renderSection()
    await user.click(screen.getByRole('button', { name: 'Delete account data' }))
    expect(await answerConfirm(user, 'cancel')).toBe('Delete your account data?')
    expect(auth.deleteAccountData).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Delete account data' }))
    await answerConfirm(user, 'confirm')
    expect(auth.deleteAccountData).toHaveBeenCalledOnce()
  })

  it('should confirm before signing out and say workouts stay on the device', async () => {
    auth.state = signedIn
    const user = renderSection()
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(await screen.findByText('Your workouts stay on this device.')).toBeInTheDocument()
    expect(await answerConfirm(user, 'confirm')).toBe('Sign out?')
    expect(auth.signOut).toHaveBeenCalledOnce()
  })
})
