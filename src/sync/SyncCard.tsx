import { CloudUpload, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from './use-auth'

const DISMISSED_KEY = 'getstrong.syncCardDismissed'

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

function saveDismissed(): void {
  try {
    localStorage.setItem(DISMISSED_KEY, '1')
  } catch {
    // Without storage the card simply shows again next time.
  }
}

/** Invites a signed-out person to sign in so workouts and XP are backed up and follow them to other devices. */
export function SyncCard() {
  const auth = useAuth()
  const [isDismissed, setIsDismissed] = useState(readDismissed)
  if (isDismissed || auth.status !== 'signedOut') return null

  function handleDismiss() {
    saveDismissed()
    setIsDismissed(true)
  }

  return (
    <section aria-labelledby="sync-card-title" className="flex flex-col gap-3 rounded-xl border border-primary bg-card p-4">
      <div className="flex items-start gap-3">
        <CloudUpload aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="flex flex-1 flex-col gap-1">
          <h2 id="sync-card-title" className="font-semibold">Sync your progress</h2>
          <p className="text-sm text-muted-foreground">
            Back up your workouts, XP and achievements, and pick up where you left off on any device.
          </p>
        </div>
        <button
          type="button"
          aria-label="Hide sync tip"
          onClick={handleDismiss}
          className="-m-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      <Link
        to="/settings"
        className="flex min-h-11 items-center justify-center rounded-xl border border-primary px-4 font-semibold text-primary"
      >
        Sign in to sync
      </Link>
    </section>
  )
}
