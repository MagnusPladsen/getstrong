import { useEffect, useState } from 'react'
import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { getSupabase, isSupabaseConfigured, isSupabaseRequested, mayHaveSession, onSupabaseRequested } from './supabase-client'
import { stopFriendPushOnSignOut } from '@/social/friend-push'
import { forgetSyncedAccount } from './sync-engine'

export type AuthState =
  | { status: 'unavailable' }
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; email: string; userId: string }

function stateFromSession(session: { user: { id: string; email?: string } } | null): AuthState {
  return session ? { status: 'signedIn', email: session.user.email ?? '', userId: session.user.id } : { status: 'signedOut' }
}

/** True when the sign-in has to be read from the Supabase library: one may be stored, or the library is in use anyway. */
function isSessionWorthReading(): boolean {
  return mayHaveSession() || isSupabaseRequested()
}

function initialState(): AuthState {
  if (!isSupabaseConfigured()) return { status: 'unavailable' }
  return isSessionWorthReading() ? { status: 'loading' } : { status: 'signedOut' }
}

/**
 * Who is signed in. With no sign-in stored on the device the answer is "signed out" at once and the Supabase
 * library is left alone; the hook starts listening the moment something else loads it (the sign-in form, a
 * social screen), so a sign-in made later still reaches every screen.
 */
export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>(initialState)

  useEffect(() => {
    let isActive = true
    let unsubscribe: (() => void) | undefined
    function listen() {
      void getSupabase().then((supabase) => {
        if (!supabase || !isActive) return
        void supabase.auth.getSession().then(({ data }) => isActive && setState(stateFromSession(data.session)))
        const { data } = supabase.auth.onAuthStateChange((_event, session) => setState(stateFromSession(session)))
        unsubscribe = () => data.subscription.unsubscribe()
      })
    }
    let stopWaiting: (() => void) | undefined
    if (!isSupabaseConfigured()) return
    if (isSessionWorthReading()) listen()
    else stopWaiting = onSupabaseRequested(listen)
    return () => {
      isActive = false
      stopWaiting?.()
      unsubscribe?.()
    }
  }, [])

  return state
}

async function requireSupabase() {
  const supabase = await getSupabase()
  if (!supabase) throw new Error(t('sync.errors.unavailable'))
  return supabase
}

export async function sendSignInCode(email: string): Promise<void> {
  const { error } = await (await requireSupabase()).auth.signInWithOtp({ email })
  if (error) throw new Error(error.message)
}

/** Signs in with the 6-digit code from the sign-in email, so the installed app signs in itself rather than the browser. */
export async function verifySignInCode(email: string, code: string): Promise<void> {
  const { error } = await (await requireSupabase()).auth.verifyOtp({ email, token: code, type: 'email' })
  if (error) throw new Error(error.message)
}

export async function signOut(): Promise<void> {
  await stopFriendPushOnSignOut().catch(() => undefined)
  const { error } = await (await requireSupabase()).auth.signOut()
  if (error) throw new Error(error.message)
  await forgetSyncedAccount(db)
}

/** Deletes every synced row for this account on the server, then signs out. Local data stays. */
export async function deleteAccountData(): Promise<void> {
  const { error } = await (await requireSupabase()).rpc('delete_my_data')
  if (error) throw new Error(error.message)
  await signOut()
}
