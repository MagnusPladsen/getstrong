import { cn } from '@/lib/utils'
import { useState, type FormEvent } from 'react'
import { confirmAction } from '@/lib/confirm-action'
import { deleteAccountData, sendSignInLink, signOut, useAuth, verifySignInCode } from '@/sync/use-auth'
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

const PENDING_SIGN_IN_KEY = 'getstrong.pendingSignIn'
const CODE_LIFETIME_MS = 60 * 60_000

/** The email a code was sent to, kept so the code step survives iOS reloading the app while the person is in Mail. */
function readPendingEmail(): string | undefined {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_SIGN_IN_KEY) ?? 'null') as { email: string; sentAt: number } | null
    return pending && Date.now() - pending.sentAt < CODE_LIFETIME_MS ? pending.email : undefined
  } catch {
    return undefined
  }
}

function savePendingEmail(email: string | undefined): void {
  try {
    if (email) localStorage.setItem(PENDING_SIGN_IN_KEY, JSON.stringify({ email, sentAt: Date.now() }))
    else localStorage.removeItem(PENDING_SIGN_IN_KEY)
  } catch {
    // Without storage the code step only lasts until the app reloads.
  }
}

const inputClass = 'min-h-11 rounded-xl border border-border bg-card px-3 text-base font-normal'

function SignInForm() {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState(readPendingEmail)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function handleSend(event: FormEvent) {
    event.preventDefault()
    setIsBusy(true)
    setError(undefined)
    try {
      await sendSignInLink(email.trim())
      savePendingEmail(email.trim())
      setSentTo(email.trim())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Couldn't send the code — please try again.")
    } finally {
      setIsBusy(false)
    }
  }

  function handleBack() {
    savePendingEmail(undefined)
    setSentTo(undefined)
  }

  if (sentTo) return <CodeForm email={sentTo} onBack={handleBack} />

  return (
    <form onSubmit={(event) => void handleSend(event)} className="flex flex-col gap-3">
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
          className={inputClass}
        />
      </label>
      <button type="submit" disabled={isBusy} className={buttonClass}>
        Email me a sign-in code
      </button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  )
}

const CODE_LENGTH = 6

/** Six digit boxes over one real input, so paste and one-time-code autofill keep working. */
function CodeInput({ code, onChange }: { code: string; onChange: (code: string) => void }) {
  const [isFocused, setIsFocused] = useState(false)
  return (
    <label className="flex flex-col gap-2 text-sm font-medium">
      6-digit code
      <span className="relative flex w-fit gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, position) => (
          <span
            key={`digit-${position}`}
            aria-hidden="true"
            className={cn(
              'flex h-14 w-11 items-center justify-center rounded-xl border bg-card font-display text-2xl font-bold tabular-nums',
              isFocused && position === Math.min(code.length, CODE_LENGTH - 1) ? 'border-primary ring-2 ring-primary/40' : 'border-border',
            )}
          >
            {code[position] ?? ''}
          </span>
        ))}
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={CODE_LENGTH}
          required
          value={code}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
          className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent opacity-0"
        />
      </span>
    </label>
  )
}

function CodeForm({ email, onBack }: { email: string; onBack: () => void }) {
  const [code, setCode] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function handleVerify(event: FormEvent) {
    event.preventDefault()
    setIsBusy(true)
    setError(undefined)
    try {
      await verifySignInCode(email, code.trim())
      savePendingEmail(undefined)
    } catch {
      setError("That code didn't work. Check it, or send a new one.")
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleVerify(event)} className="flex flex-col gap-3">
      <p role="status" className="text-sm text-muted-foreground">
        We emailed a 6-digit code to {email}.
      </p>
      <CodeInput code={code} onChange={setCode} />
      <button type="submit" disabled={isBusy || code.length !== 6} className={buttonClass}>
        Sign in
      </button>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <button type="button" onClick={onBack} className="min-h-11 text-sm font-medium text-muted-foreground">
        Use a different email
      </button>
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
