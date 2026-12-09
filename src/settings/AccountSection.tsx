import { useState, type FormEvent } from 'react'
import { confirmAction } from '@/lib/confirm-action'
import { deleteAccountData, sendSignInLink, signOut, useAuth } from '@/sync/use-auth'
import { requestSync, useSyncStatus } from '@/sync/use-sync'

const buttonClass = 'flex min-h-11 items-center justify-center rounded-full border border-border px-4 font-medium disabled:opacity-50'
const RELATIVE_TIME = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

function formatSyncedAgo(syncedAt: number, now: number): string {
  const minutes = Math.round((syncedAt - now) / 60_000)
  if (minutes > -1) return 'Synced just now'
  if (minutes > -60) return `Synced ${RELATIVE_TIME.format(minutes, 'minute')}`
  const hours = Math.round(minutes / 60)
  if (hours > -24) return `Synced ${RELATIVE_TIME.format(hours, 'hour')}`
  return `Synced ${RELATIVE_TIME.format(Math.round(hours / 24), 'day')}`
}

function SignInForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string>()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setStatus('sending')
    setError(undefined)
    try {
      await sendSignInLink(email.trim())
      setStatus('sent')
    } catch (caught) {
      setStatus('idle')
      setError(caught instanceof Error ? caught.message : "Couldn't send the link — please try again.")
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Sign in to back up your workouts and use GetStrong on more devices. Everything keeps working without an account.
      </p>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="min-h-11 rounded-xl border border-border bg-card px-3 text-base font-normal"
        />
      </label>
      <button type="submit" disabled={status === 'sending'} className={buttonClass}>
        Email me a sign-in link
      </button>
      <p role="status" className="text-sm text-muted-foreground">
        {status === 'sent' ? 'Check your email for the link.' : ''}
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  )
}

function SignedInView({ email }: { email: string }) {
  const { lastSyncedAt, isSyncing, error } = useSyncStatus()
  const [now] = useState(() => Date.now())

  async function handleSignOut() {
    const isConfirmed = await confirmAction({
      title: 'Sign out?',
      message: 'Your workouts stay on this device.',
      confirmLabel: 'Sign out',
      isDestructive: false,
    })
    if (isConfirmed) await signOut()
  }

  async function handleDelete() {
    const isConfirmed = await confirmAction({
      title: 'Delete your account data?',
      message: 'This removes your synced workouts from the server and signs you out. Workouts on this device stay.',
      confirmLabel: 'Delete',
    })
    if (isConfirmed) await deleteAccountData()
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="font-medium">Signed in as {email}</p>
      <p role="status" className="text-sm text-muted-foreground">
        {isSyncing ? 'Syncing…' : lastSyncedAt ? formatSyncedAgo(lastSyncedAt, Math.max(now, lastSyncedAt)) : 'Not synced yet'}
      </p>
      {error && <p className="text-sm text-destructive">Last sync failed: {error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={isSyncing} onClick={requestSync} className={buttonClass}>
          Sync now
        </button>
        <button type="button" onClick={() => void handleSignOut()} className={buttonClass}>
          Sign out
        </button>
        <button type="button" onClick={() => void handleDelete()} className={`${buttonClass} text-destructive`}>
          Delete account data
        </button>
      </div>
    </div>
  )
}

export default function AccountSection() {
  const auth = useAuth()
  if (auth.status === 'unavailable') return null
  return (
    <section aria-label="Account" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Account</h2>
      {auth.status === 'loading' && <p className="text-sm text-muted-foreground">Checking sign-in…</p>}
      {auth.status === 'signedOut' && <SignInForm />}
      {auth.status === 'signedIn' && <SignedInView email={auth.email} />}
    </section>
  )
}
