import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { FriendActivityCard } from './FriendActivityCard'
import { clearCachedFriends, readCachedFriends, writeCachedFriends } from './friends-cache'
import type { Friend } from './social-api'

const server = vi.hoisted(() => ({ answer: undefined as ((friends: Friend[]) => void) | undefined, auth: { status: 'signedIn', email: 'me@example.test', userId: 'u1' } as { status: string; email?: string; userId?: string } }))

vi.mock('@/sync/use-auth', () => ({ useAuth: () => server.auth }))
vi.mock('./social-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./social-api')>()),
  // The network stays silent until the test answers.
  listFriends: () => new Promise<Friend[]>((resolve) => (server.answer = resolve)),
  listHighFives: async () => [],
  listHighFiveCounts: async () => ({}),
}))

const DAY_MS = 86_400_000
const request = (id: string): Friend => ({ id, username: id, status: 'pending', isIncoming: true })
const renderCard = () => render(<MemoryRouter><FriendActivityCard /></MemoryRouter>)

beforeEach(() => {
  localStorage.clear()
  server.auth = { status: 'signedIn', email: 'me@example.test', userId: 'u1' }
})

describe('the friends card on Home', () => {
  it('should draw from the last visit before the network answers', () => {
    writeCachedFriends('u1', [request('a')])
    renderCard()
    expect(screen.getByRole('heading', { name: 'Friend activity' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /1 friend request$/ })).toBeInTheDocument()
  })

  it('should stay away on a first visit until the network answers, then remember the list', async () => {
    renderCard()
    expect(screen.queryByRole('heading', { name: 'Friend activity' })).not.toBeInTheDocument()
    server.answer?.([request('a'), request('b')])
    expect(await screen.findByRole('link', { name: /2 friend requests$/ })).toBeInTheDocument()
    expect(readCachedFriends('u1')?.map((friend) => friend.id)).toEqual(['a', 'b'])
  })

  it('should swap the remembered list for the fresh one', async () => {
    writeCachedFriends('u1', [request('a')])
    renderCard()
    server.answer?.([])
    expect(await screen.findByText('Add friends to see what they train.')).toBeInTheDocument()
    expect(screen.queryByText(/friend request/)).not.toBeInTheDocument()
  })

  it('should forget the list when nobody is signed in', () => {
    writeCachedFriends('u1', [request('a')])
    server.auth = { status: 'signedOut' }
    renderCard()
    expect(screen.queryByRole('heading', { name: 'Friend activity' })).not.toBeInTheDocument()
    expect(readCachedFriends('u1')).toBeUndefined()
  })
})

describe('the remembered friends list', () => {
  it('should only be read by the person it was saved for', () => {
    writeCachedFriends('u1', [request('a')])
    expect(readCachedFriends('u2')).toBeUndefined()
  })

  it('should be dropped after a week', () => {
    writeCachedFriends('u1', [request('a')], 1_000)
    expect(readCachedFriends('u1', 1_000 + 6 * DAY_MS)).toHaveLength(1)
    expect(readCachedFriends('u1', 1_000 + 8 * DAY_MS)).toBeUndefined()
  })

  it('should skip anything that is not a friend, and survive broken storage', () => {
    localStorage.setItem('gs-home-friends', JSON.stringify({ userId: 'u1', savedAt: Date.now(), friends: [request('a'), { id: 5 }, null, 'x'] }))
    expect(readCachedFriends('u1')?.map((friend) => friend.id)).toEqual(['a'])
    localStorage.setItem('gs-home-friends', '{not json')
    expect(readCachedFriends('u1')).toBeUndefined()
    clearCachedFriends()
    expect(localStorage.getItem('gs-home-friends')).toBeNull()
  })
})
