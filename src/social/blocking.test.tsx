import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmHost } from '@/components/ConfirmHost'
import { answerConfirm } from '@/test/confirm-dialog'
import { BlockedList } from './BlockedList'
import { RequestRow } from './RequestRow'
import { swipeRowLeft } from '@/test/touch-gestures'
import { removeFriendship, type Friend } from './social-api'

const api = vi.hoisted(() => ({
  block: vi.fn(async () => undefined),
  unblock: vi.fn(async () => undefined),
  blocked: ['spammer'],
}))

vi.mock('./social-api', () => ({
  acceptFriendRequest: vi.fn(),
  removeFriendship: vi.fn(),
  blockFriendship: api.block,
  unblockUser: api.unblock,
  listBlocked: async () => api.blocked,
}))

const request: Friend = { id: 'r1', username: 'spammer', status: 'pending', isIncoming: true }

test('should block someone from their request after asking', async () => {
  const user = userEvent.setup()
  const onChanged = vi.fn()
  render(<><ul><RequestRow friend={request} onChanged={onChanged} /></ul><ConfirmHost /></>)
  await user.click(screen.getByRole('button', { name: 'Block @spammer' }))
  await answerConfirm(user, 'confirm')
  await vi.waitFor(() => expect(onChanged).toHaveBeenCalled())
  expect(api.block).toHaveBeenCalledWith('r1')
})

test('should not block when the question is cancelled', async () => {
  const user = userEvent.setup()
  api.block.mockClear()
  render(<><ul><RequestRow friend={request} onChanged={vi.fn()} /></ul><ConfirmHost /></>)
  await user.click(screen.getByRole('button', { name: 'Block @spammer' }))
  await answerConfirm(user, 'cancel')
  expect(api.block).not.toHaveBeenCalled()
})

test('should list blocked people and unblock them', async () => {
  const user = userEvent.setup()
  render(<BlockedList refreshKey={0} />)
  await user.click(await screen.findByRole('button', { name: 'Unblock @spammer' }))
  expect(api.unblock).toHaveBeenCalledWith('spammer')
  await vi.waitFor(() => expect(screen.queryByRole('region', { name: 'Blocked' })).not.toBeInTheDocument())
})

test('should decline a request when its row is swiped to the left', async () => {
  const onChanged = vi.fn()
  render(<ul><RequestRow friend={request} onChanged={onChanged} /></ul>)
  swipeRowLeft(screen.getByText('@spammer'), 260)
  await vi.waitFor(() => expect(onChanged).toHaveBeenCalled())
  expect(removeFriendship).toHaveBeenCalledWith('r1')
})
