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

const requestListeners = new Set<() => void>()

/** True once anything has asked for the client, so the library is loaded or on its way. */
export function isSupabaseRequested(): boolean {
  return clientPromise !== undefined
}

/** Calls back the first time the client is asked for. Returns a function that stops waiting. */
export function onSupabaseRequested(listener: () => void): () => void {
  requestListeners.add(listener)
  return () => requestListeners.delete(listener)
}

/** How the Supabase library names what it keeps in localStorage: `sb-<project>-auth-token`, plus helpers that start the same. */
const SESSION_KEY = /^sb-.+-auth-token/
/** A sign-in link that lands back in the app carries one of these, and the library reads it at start. */
const SIGN_IN_RETURN = /[#?&](access_token|code|error_description)=/

/**
 * Whether this device may hold a sign-in. False means nobody is signed in, known without loading the Supabase
 * library, so a signed-out launch never fetches it. Unsure counts as true.
 */
export function mayHaveSession(): boolean {
  try {
    if (SIGN_IN_RETURN.test(window.location.hash + window.location.search)) return true
    for (let index = 0; index < localStorage.length; index++) {
      if (SESSION_KEY.test(localStorage.key(index) ?? '')) return true
    }
    return false
  } catch {
    return true
  }
}

/** The shared Supabase client, loaded on first use, or undefined when this build has no Supabase settings. */
export async function getSupabase(): Promise<SupabaseClient | undefined> {
  const settings = readSettings()
  if (!settings) return undefined
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(settings.url, settings.publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }),
    )
    const waiting = [...requestListeners]
    requestListeners.clear()
    waiting.forEach((listener) => listener())
  }
  return clientPromise
}
