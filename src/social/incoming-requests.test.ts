import type { Friend } from './social-api'
import { countIncomingRequests, getIncomingRequestCount, setIncomingRequestCount, subscribeIncomingRequests } from './incoming-requests'

function friend(id: string, status: Friend['status'], isIncoming: boolean): Friend {
  return { id, username: id, status, isIncoming }
}

describe('countIncomingRequests', () => {
  it('should count only pending requests sent to me', () => {
    const friends = [friend('a', 'pending', true), friend('b', 'pending', false), friend('c', 'accepted', true), friend('d', 'pending', true)]
    expect(countIncomingRequests(friends)).toBe(2)
  })

  it('should be zero when there are no friends', () => {
    expect(countIncomingRequests([])).toBe(0)
  })
})

describe('incoming request store', () => {
  afterEach(() => setIncomingRequestCount(0))

  it('should tell subscribers when the count changes', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeIncomingRequests(listener)
    setIncomingRequestCount(3)
    unsubscribe()
    expect(listener).toHaveBeenCalledOnce()
  })

  it('should keep the latest count', () => {
    setIncomingRequestCount(2)
    expect(getIncomingRequestCount()).toBe(2)
  })
})
