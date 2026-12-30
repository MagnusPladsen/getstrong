import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ConfirmHost } from '@/components/ConfirmHost'
import { ToastHost } from '@/components/ToastHost'
import { answerConfirm } from '@/test/confirm-dialog'
import { swipeRowLeft } from '@/test/touch-gestures'
import { FriendRow } from './FriendRow'
import type { Friend } from './social-api'

const api = vi.hoisted(() => ({ removeFriendship: vi.fn(async () => undefined) }))

vi.mock('@/sync/use-auth', () => ({ useAuth: () => ({ status: 'signedIn', email: '', userId: 'row-user' }) }))
vi.mock('./social-api', () => ({
  listHighFives: async () => [],
  listHighFiveCounts: async () => ({}),
  setHighFive: vi.fn(),
  removeFriendship: api.removeFriendship,
}))

const friend: Friend = { id: 'f1', username: 'anna', status: 'accepted', isIncoming: false }

function renderRow(onRemoved = vi.fn()) {
  render(
    <MemoryRouter>
      <ul>
        <FriendRow friend={friend} onRemoved={onRemoved} />
      </ul>
      <ConfirmHost />
      <ToastHost />
    </MemoryRouter>,
  )
  return onRemoved
}

beforeEach(() => api.removeFriendship.mockClear())

test('should remove a friend when their row is swiped left and the question is confirmed', async () => {
  const user = userEvent.setup()
  const onRemoved = renderRow()
  swipeRowLeft(screen.getByRole('listitem'), 220)
  expect(await screen.findByText('Remove @anna?')).toBeInTheDocument()
  await answerConfirm(user, 'confirm')
  await vi.waitFor(() => expect(onRemoved).toHaveBeenCalledTimes(1))
  expect(api.removeFriendship).toHaveBeenCalledWith('f1')
  expect(await screen.findByText('@anna is no longer a friend')).toBeInTheDocument()
})

test('should keep the friend and bring the row back when the question is cancelled', async () => {
  const user = userEvent.setup()
  const onRemoved = renderRow()
  swipeRowLeft(screen.getByRole('listitem'), 220)
  await screen.findByText('Remove @anna?')
  await answerConfirm(user, 'cancel')
  expect(api.removeFriendship).not.toHaveBeenCalled()
  expect(onRemoved).not.toHaveBeenCalled()
  expect(screen.getByRole('link', { name: /@anna/ })).toBeInTheDocument()
})

test('should not remove a friend on a short swipe', () => {
  renderRow()
  swipeRowLeft(screen.getByRole('listitem'), 30)
  expect(screen.queryByText('Remove @anna?')).not.toBeInTheDocument()
})
