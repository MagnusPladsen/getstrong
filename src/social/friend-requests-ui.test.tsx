import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import TabBar from '@/components/TabBar'
import { FriendActivityCard } from './FriendActivityCard'
import { setIncomingRequestCount } from './incoming-requests'
import type { Friend } from './social-api'

const friends = vi.hoisted(() => ({ list: [] as Friend[] }))

vi.mock('@/sync/use-auth', () => ({ useAuth: () => ({ status: 'signedIn', email: 'me@example.test', userId: 'u1' }) }))
vi.mock('./social-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./social-api')>()),
  listFriends: async () => friends.list,
  listHighFives: async () => [{ friendId: 'a', isMine: false, username: 'anna', kind: 'workout', at: 1, createdAt: Date.now() }],
  listHighFiveCounts: async () => ({}),
}))

function request(id: string, isIncoming: boolean): Friend {
  return { id, username: id, status: 'pending', isIncoming }
}

afterEach(() => {
  setIncomingRequestCount(0)
  friends.list = []
})

describe('friend request alerts', () => {
  it('should count waiting requests and new high-fives on the Home tab', async () => {
    friends.list = [request('a', true), request('b', true)]
    render(<MemoryRouter><TabBar /></MemoryRouter>)
    expect(await screen.findByRole('link', { name: 'Home, 3 new notifications' })).toBeInTheDocument()
  })

  it('should show waiting requests on the Home friend card', async () => {
    friends.list = [request('a', true), request('b', false)]
    render(<MemoryRouter><FriendActivityCard /></MemoryRouter>)
    expect(await screen.findByRole('link', { name: /1 friend request$/ })).toHaveAttribute('href', '/friends')
  })

  it('should not count requests I sent', async () => {
    friends.list = [request('b', false)]
    render(<MemoryRouter><FriendActivityCard /></MemoryRouter>)
    await screen.findByText('Add friends to see what they train.')
    expect(screen.queryByText(/friend request/)).not.toBeInTheDocument()
  })
})
