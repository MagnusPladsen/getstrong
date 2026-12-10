import { renderHook, waitFor } from '@testing-library/react'
import type { HighFive } from './high-fives'
import { useHighFives } from './use-high-fives'

const auth = vi.hoisted(() => ({ userId: 'anna' }))
const highFivesByUser: Record<string, HighFive[]> = {
  anna: [{ friendId: 'f1', isMine: false, username: 'bodil', kind: 'workout', at: 1, createdAt: 1 }],
  cleo: [],
}

vi.mock('@/sync/use-auth', () => ({ useAuth: () => ({ status: 'signedIn', email: '', userId: auth.userId }) }))
vi.mock('./social-api', () => ({
  listHighFives: async () => highFivesByUser[auth.userId],
  listHighFiveCounts: async () => ({}),
  setHighFive: async () => undefined,
}))

test('should not show the last account’s high-fives after someone else signs in', async () => {
  const { result, rerender } = renderHook(() => useHighFives())
  await waitFor(() => expect(result.current).toMatchObject({ status: 'ready', highFives: highFivesByUser.anna }))

  auth.userId = 'cleo'
  rerender()
  expect(result.current.status === 'ready' && result.current.highFives).not.toEqual(highFivesByUser.anna)
  await waitFor(() => expect(result.current).toMatchObject({ status: 'ready', highFives: [] }))
})
