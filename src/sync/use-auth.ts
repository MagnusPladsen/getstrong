import { useEffect, useState } from 'react'
import { db } from '@/db/db'
import { getSupabase } from './supabase-client'
import { forgetSyncedAccount } from './sync-engine'

export type AuthState =
  | { status: 'unavailable' }
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; email: string; userId: string }

function stateFromSession(session: { user: { id: string; email?: string } } | null): AuthState {
  return session ? { status: 'signedIn', email: session.user.email ?? '', userId: session.user.id } : { status: 'signedOut' }
}

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>(() => (getSupabase() ? { status: 'loading' } : { status: 'unavailable' }))

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => setState(stateFromSession(data.session)))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState(stateFromSession(session)))
    return () => data.subscription.unsubscribe()
  }, [])

  return state
}

function requireSupabase() {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Sign-in is not available in this build.')
  return supabase
}

export async function sendSignInLink(email: string): Promise<void> {
  const { error } = await requireSupabase().auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${window.location.origin}/settings` },
  })
  if (error) throw new Error(error.message)
}

/** Signs in with the 6-digit code from the sign-in email; works inside the installed app where the link would open the browser. */
export async function verifySignInCode(email: string, code: string): Promise<void> {
  const { error } = await requireSupabase().auth.verifyOtp({ email, token: code, type: 'email' })
  if (error) throw new Error(error.message)
}

export async function signOut(): Promise<void> {
  const { error } = await requireSupabase().auth.signOut()
  if (error) throw new Error(error.message)
  await forgetSyncedAccount(db)
}

/** Deletes every synced row for this account on the server, then signs out. Local data stays. */
export async function deleteAccountData(): Promise<void> {
  const { error } = await requireSupabase().rpc('delete_my_data')
  if (error) throw new Error(error.message)
  await signOut()
}
