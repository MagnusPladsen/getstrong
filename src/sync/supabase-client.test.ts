import { getSupabase, isSupabaseConfigured, mayHaveSession } from './supabase-client'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('getSupabase', () => {
  it('should be unavailable when no Supabase settings are present', async () => {
    expect(isSupabaseConfigured()).toBe(false)
    expect(await getSupabase()).toBeUndefined()
  })

  it('should use the Vercel Supabase integration names when the VITE names are missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
    expect(isSupabaseConfigured()).toBe(true)
    expect(await getSupabase()).toBeDefined()
  })
})

describe('mayHaveSession', () => {
  afterEach(() => {
    localStorage.clear()
    window.history.replaceState({}, '', '/')
  })

  it('should be false on a device where nobody has signed in', () => {
    localStorage.setItem('gs-theme', 'volt')
    expect(mayHaveSession()).toBe(false)
  })

  it('should be true when the Supabase library has stored a sign-in', () => {
    localStorage.setItem('sb-abcdefgh-auth-token', '{}')
    expect(mayHaveSession()).toBe(true)
  })

  it('should be true while a sign-in is half done', () => {
    localStorage.setItem('sb-abcdefgh-auth-token-code-verifier', 'x')
    expect(mayHaveSession()).toBe(true)
  })

  it('should be true when the page was opened from a sign-in link', () => {
    window.history.replaceState({}, '', '/#access_token=abc&refresh_token=def')
    expect(mayHaveSession()).toBe(true)
    window.history.replaceState({}, '', '/?code=abc')
    expect(mayHaveSession()).toBe(true)
  })

  it('should be true when storage cannot be read', () => {
    const length = vi.spyOn(Storage.prototype, 'length', 'get').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(mayHaveSession()).toBe(true)
    length.mockRestore()
  })
})

describe('waiting for the first request', () => {
  it('should tell listeners once when the client is first asked for', async () => {
    vi.resetModules()
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'sb_publishable_test')
    const fresh = await import('./supabase-client')
    const listener = vi.fn()
    const stopped = vi.fn()
    fresh.onSupabaseRequested(listener)
    fresh.onSupabaseRequested(stopped)()
    expect(fresh.isSupabaseRequested()).toBe(false)

    await fresh.getSupabase()
    await fresh.getSupabase()

    expect(fresh.isSupabaseRequested()).toBe(true)
    expect(listener).toHaveBeenCalledTimes(1)
    expect(stopped).not.toHaveBeenCalled()
  })
})
