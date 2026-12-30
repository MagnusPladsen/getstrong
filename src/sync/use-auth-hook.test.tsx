import { act, renderHook, waitFor } from '@testing-library/react'
import { useAuth } from './use-auth'

type AuthListener = (event: string, session: { user: { id: string; email: string } } | null) => void

const fake = vi.hoisted(() => ({
  mayHaveSession: false,
  isRequested: false,
  waiting: [] as (() => void)[],
  authListeners: [] as AuthListener[],
  session: null as { user: { id: string; email: string } } | null,
  getSupabase: vi.fn(),
}))

vi.mock('./supabase-client', () => ({
  isSupabaseConfigured: () => true,
  mayHaveSession: () => fake.mayHaveSession,
  isSupabaseRequested: () => fake.isRequested,
  onSupabaseRequested: (listener: () => void) => {
    fake.waiting.push(listener)
    return () => fake.waiting.splice(fake.waiting.indexOf(listener), 1)
  },
  getSupabase: fake.getSupabase,
}))

const client = {
  auth: {
    getSession: async () => ({ data: { session: fake.session } }),
    onAuthStateChange: (listener: AuthListener) => {
      fake.authListeners.push(listener)
      return { data: { subscription: { unsubscribe: () => undefined } } }
    },
  },
}

/** What the real module does when something first asks for the client. */
function requestClient() {
  fake.isRequested = true
  fake.waiting.splice(0).forEach((listener) => listener())
}

beforeEach(() => {
  Object.assign(fake, { mayHaveSession: false, isRequested: false, waiting: [], authListeners: [], session: null })
  fake.getSupabase.mockReset().mockResolvedValue(client)
})

test('should say signed out at once and leave the Supabase library alone when no sign-in is stored', async () => {
  const { result } = renderHook(() => useAuth())

  expect(result.current).toEqual({ status: 'signedOut' })
  await act(async () => undefined)
  expect(fake.getSupabase).not.toHaveBeenCalled()
})

test('should read the stored sign-in when there may be one', async () => {
  fake.mayHaveSession = true
  fake.session = { user: { id: 'u1', email: 'a@b.c' } }

  const { result } = renderHook(() => useAuth())

  expect(result.current).toEqual({ status: 'loading' })
  await waitFor(() => expect(result.current).toEqual({ status: 'signedIn', email: 'a@b.c', userId: 'u1' }))
})

test('should hear about a sign-in made later through the sign-in form', async () => {
  const { result } = renderHook(() => useAuth())
  expect(result.current).toEqual({ status: 'signedOut' })

  await act(async () => requestClient())
  expect(fake.getSupabase).toHaveBeenCalledTimes(1)
  act(() => fake.authListeners.forEach((listener) => listener('SIGNED_IN', { user: { id: 'u2', email: 'x@y.z' } })))

  expect(result.current).toEqual({ status: 'signedIn', email: 'x@y.z', userId: 'u2' })
})

test('should stop waiting when the screen goes away', () => {
  const { unmount } = renderHook(() => useAuth())
  expect(fake.waiting).toHaveLength(1)
  unmount()
  expect(fake.waiting).toHaveLength(0)
})

test('should listen straight away when the library is already in use', async () => {
  fake.isRequested = true
  renderHook(() => useAuth())
  await waitFor(() => expect(fake.getSupabase).toHaveBeenCalledTimes(1))
})
