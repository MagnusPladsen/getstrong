import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ToastHost } from '@/components/ToastHost'
import { FriendSearch } from './FriendSearch'
import { SocialError, type Friend, type ProfileSearchOutcome } from './social-api'

const api = vi.hoisted(() => ({
  search: vi.fn(),
  send: vi.fn(),
  accept: vi.fn(),
  isUnsupported: false,
}))

vi.mock('./social-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./social-api')>()),
  searchProfiles: api.search,
  sendFriendRequest: api.send,
  acceptFriendRequest: api.accept,
  isProfileSearchUnsupported: () => api.isUnsupported,
}))

function found(...usernames: string[]): ProfileSearchOutcome {
  return { status: 'found', people: usernames.map((username, index) => ({ username, level: index + 2 })) }
}

function renderSearch(friends: Friend[] = [], onChanged = vi.fn()) {
  const user = userEvent.setup()
  const view = render(
    <MemoryRouter>
      <FriendSearch friends={friends} onChanged={onChanged} />
      <ToastHost />
    </MemoryRouter>,
  )
  return { user, onChanged, ...view }
}

const searchBox = () => screen.getByRole('searchbox', { name: 'Find people by username' })

function setOnline(isOnline: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline)
  act(() => void window.dispatchEvent(new Event(isOnline ? 'online' : 'offline')))
}

beforeEach(() => {
  api.search.mockReset().mockResolvedValue(found())
  api.send.mockReset().mockResolvedValue('pending')
  api.accept.mockReset().mockResolvedValue(undefined)
  api.isUnsupported = false
})

afterEach(() => vi.restoreAllMocks())

describe('searching', () => {
  it('should wait for a pause in typing, then search once for the whole text', async () => {
    api.search.mockResolvedValue(found('anna', 'annabel'))
    const { user } = renderSearch()
    await user.type(searchBox(), 'Anna')
    expect(api.search).not.toHaveBeenCalled()
    expect(await screen.findByRole('link', { name: 'View @anna’s profile' })).toHaveAttribute('href', '/u/anna')
    expect(api.search).toHaveBeenCalledTimes(1)
    expect(api.search.mock.calls[0][0]).toBe('anna')
    expect(screen.getByRole('list', { name: 'People found' }).children).toHaveLength(2)
    expect(screen.getByText('Level 3 · Rookie')).toBeInTheDocument()
  })

  it('should not search for a single character', async () => {
    const { user } = renderSearch()
    await user.type(searchBox(), '@a')
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(api.search).not.toHaveBeenCalled()
    expect(screen.getByText('Type 2 letters or more. A close spelling is enough. Only people with a public profile show up.')).toBeVisible()
  })

  it('should ignore an answer that arrives after a newer search', async () => {
    const answers = new Map<string, (outcome: ProfileSearchOutcome) => void>()
    api.search.mockImplementation((query: string) => new Promise<ProfileSearchOutcome>((resolve) => answers.set(query, resolve)))
    const { user } = renderSearch()
    await user.type(searchBox(), 'an')
    await waitFor(() => expect(answers.has('an')).toBe(true))
    await user.type(searchBox(), 'na')
    await waitFor(() => expect(answers.has('anna')).toBe(true))
    act(() => answers.get('anna')!(found('annabel')))
    act(() => answers.get('an')!(found('anders')))
    expect(await screen.findByText('@annabel')).toBeInTheDocument()
    expect(screen.queryByText('@anders')).not.toBeInTheDocument()
  })

  it('should cancel the request for a search that was replaced', async () => {
    const signals: AbortSignal[] = []
    api.search.mockImplementation((_query: string, signal: AbortSignal) => {
      signals.push(signal)
      return new Promise<ProfileSearchOutcome>(() => undefined)
    })
    const { user } = renderSearch()
    await user.type(searchBox(), 'an')
    await waitFor(() => expect(signals).toHaveLength(1))
    await user.type(searchBox(), 'na')
    await waitFor(() => expect(signals).toHaveLength(2))
    expect([signals[0].aborted, signals[1].aborted]).toEqual([true, false])
  })

  it('should show an earlier spelling again without asking the server twice', async () => {
    api.search.mockImplementation(async (query: string) => found(query === 'anna' ? 'anna' : 'annabel'))
    const { user } = renderSearch()
    await user.type(searchBox(), 'anna')
    await screen.findByText('@anna')
    await user.type(searchBox(), 'b')
    await screen.findByText('@annabel')
    await user.type(searchBox(), '{Backspace}')
    expect(screen.getByText('@anna')).toBeInTheDocument()
    expect(screen.queryByText('@annabel')).not.toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(api.search.mock.calls.map(([query]) => query as string)).toEqual(['anna', 'annab'])
  })

  it('should say when no one is close and still offer the exact username', async () => {
    const { user } = renderSearch()
    await user.type(searchBox(), 'zzyzx')
    expect(await screen.findByText('No public profile is close to “zzyzx”. Check the spelling.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send request to @zzyzx' })).toBeInTheDocument()
  })

  it('should offer to try again when the search fails', async () => {
    api.search.mockRejectedValueOnce(new Error('network'))
    const { user } = renderSearch()
    await user.type(searchBox(), 'anna')
    expect(await screen.findByText('Couldn’t search. Check your connection.')).toBeInTheDocument()
    api.search.mockResolvedValue(found('anna'))
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('@anna')).toBeInTheDocument()
  })

  it('should explain the pause after too many searches and let you try again', async () => {
    api.search.mockResolvedValue({ status: 'rateLimited' })
    const { user } = renderSearch()
    await user.type(searchBox(), 'anna')
    expect(await screen.findByText('That’s a lot of searches. Wait a minute, then try again.')).toBeInTheDocument()
    api.search.mockResolvedValue(found('anna'))
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('@anna')).toBeInTheDocument()
  })

  it('should point to settings when you have no username yet', async () => {
    api.search.mockResolvedValue({ status: 'needsUsername' })
    const { user } = renderSearch()
    await user.type(searchBox(), 'anna')
    expect(await screen.findByText(/Pick your own username first/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Profile settings' })).toHaveAttribute('href', '/settings')
    expect(screen.queryByRole('button', { name: /Send request/ })).not.toBeInTheDocument()
  })

  it('should not search while offline, and search when back online', async () => {
    api.search.mockResolvedValue(found('anna'))
    setOnline(false)
    const { user } = renderSearch()
    await user.type(searchBox(), 'anna')
    expect(await screen.findByText('You’re offline. Search works again when you’re back online.')).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(api.search).not.toHaveBeenCalled()
    setOnline(true)
    expect(await screen.findByText('@anna')).toBeInTheDocument()
  })

  it('should clear the search with the clear button', async () => {
    api.search.mockResolvedValue(found('anna'))
    const { user } = renderSearch()
    await user.type(searchBox(), 'anna')
    await screen.findByText('@anna')
    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(searchBox()).toHaveValue('')
    expect(screen.queryByText('@anna')).not.toBeInTheDocument()
  })
})

describe('adding from the results', () => {
  it('should send a request and turn Add into Requested', async () => {
    api.search.mockResolvedValue(found('anna', 'annabel'))
    const { user, onChanged } = renderSearch()
    await user.type(searchBox(), 'anna')
    await user.click(await screen.findByRole('button', { name: 'Add @anna as a friend' }))
    const row = screen.getByText('@anna').closest('li')!
    expect(await within(row).findByText('Requested')).toBeInTheDocument()
    expect(api.send).toHaveBeenCalledWith('anna')
    expect(onChanged).toHaveBeenCalled()
    expect(screen.getByText('Friend request sent to @anna.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add @annabel as a friend' })).toBeInTheDocument()
  })

  it('should show who is already a friend, asked, or waiting for your answer', async () => {
    api.search.mockResolvedValue(found('anna', 'bodil', 'cleo'))
    const friends: Friend[] = [
      { id: 'f1', username: 'anna', status: 'accepted', isIncoming: false },
      { id: 'f2', username: 'bodil', status: 'pending', isIncoming: false },
      { id: 'f3', username: 'cleo', status: 'pending', isIncoming: true },
    ]
    const { user, onChanged } = renderSearch(friends)
    await user.type(searchBox(), 'an')
    expect(within((await screen.findByText('@anna')).closest('li')!).getByText('Friends')).toBeInTheDocument()
    expect(within(screen.getByText('@bodil').closest('li')!).getByText('Requested')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Accept @cleo’s friend request' }))
    expect(await within(screen.getByText('@cleo').closest('li')!).findByText('Friends')).toBeInTheDocument()
    expect(api.accept).toHaveBeenCalledWith('f3')
    expect(onChanged).toHaveBeenCalled()
  })

  it('should bring Add back when a request sent from here is cancelled', async () => {
    api.search.mockResolvedValue(found('anna'))
    const { user, rerender } = renderSearch()
    const show = (friends: Friend[]) => rerender(<MemoryRouter><FriendSearch friends={friends} onChanged={vi.fn()} /></MemoryRouter>)
    await user.type(searchBox(), 'anna')
    await user.click(await screen.findByRole('button', { name: 'Add @anna as a friend' }))
    await screen.findByText('Requested')
    show([{ id: 'f1', username: 'anna', status: 'pending', isIncoming: false }])
    expect(screen.getByText('Requested')).toBeInTheDocument()
    show([])
    expect(screen.getByRole('button', { name: 'Add @anna as a friend' })).toBeInTheDocument()
  })

  it('should send a request to an exact username that is not in the results', async () => {
    api.search.mockResolvedValue(found('annabel'))
    const { user } = renderSearch()
    await user.type(searchBox(), 'anna')
    await user.click(await screen.findByRole('button', { name: 'Send request to @anna' }))
    await waitFor(() => expect(api.send).toHaveBeenCalledWith('anna'))
    expect(await screen.findByText('Friend request sent to @anna.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Send request to @anna' })).not.toBeInTheDocument()
  })

  it('should not offer the exact username when it is already in the results', async () => {
    api.search.mockResolvedValue(found('anna'))
    const { user } = renderSearch()
    await user.type(searchBox(), 'anna')
    await screen.findByText('@anna')
    expect(screen.queryByRole('button', { name: /Send request to/ })).not.toBeInTheDocument()
  })

  it('should say when no one has the exact username', async () => {
    api.send.mockRejectedValue(new SocialError('No one has that username', 'P0002'))
    const { user } = renderSearch()
    await user.type(searchBox(), 'ghost')
    await user.click(await screen.findByRole('button', { name: 'Send request to @ghost' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No one has the username @ghost.')
  })
})

describe('when the server cannot search yet', () => {
  it('should fall back to adding by exact username without showing an error', async () => {
    api.search.mockResolvedValue({ status: 'unsupported' })
    const { user } = renderSearch()
    await user.type(searchBox(), 'Anna')
    const exactBox = await screen.findByRole('searchbox', { name: 'Add a friend by username' })
    expect(exactBox).toHaveValue('Anna')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Friend request sent to @anna.')
    expect(api.send).toHaveBeenCalledWith('anna')
    expect(exactBox).toHaveValue('')
    expect(api.search).toHaveBeenCalledTimes(1)
  })

  it('should start in exact-username mode once the server is known not to search', async () => {
    api.isUnsupported = true
    api.send.mockResolvedValue('accepted')
    const { user, onChanged } = renderSearch()
    await user.type(screen.getByRole('searchbox', { name: 'Add a friend by username' }), 'bodil{Enter}')
    expect(await screen.findByText('You and @bodil are now friends.')).toBeInTheDocument()
    expect(api.search).not.toHaveBeenCalled()
    expect(onChanged).toHaveBeenCalled()
  })
})
