import { getSupabase, isSupabaseConfigured } from './supabase-client'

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
