import type { SupabaseClient } from '@supabase/supabase-js'

let clientPromise: Promise<SupabaseClient> | undefined

function readSettings(): { url: string; publishableKey: string } | undefined {
  const env = import.meta.env as Record<string, string | undefined>
  const url = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  return url && publishableKey ? { url, publishableKey } : undefined
}

/** Whether this build has Supabase settings, without loading the Supabase library. */
export function isSupabaseConfigured(): boolean {
  return readSettings() !== undefined
}

/** The shared Supabase client, loaded on first use, or undefined when this build has no Supabase settings. */
export async function getSupabase(): Promise<SupabaseClient | undefined> {
  const settings = readSettings()
  if (!settings) return undefined
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(settings.url, settings.publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }),
  )
  return clientPromise
}
