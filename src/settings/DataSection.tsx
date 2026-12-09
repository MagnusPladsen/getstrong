import { useEffect, useState, type ChangeEvent } from 'react'
import { db } from '@/db/db'
import { getPersistenceStatus, requestPersistentStorage, type PersistenceStatus } from '@/db/storage-persist'
import { confirmAction } from '@/lib/confirm-action'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { useAuth } from '@/sync/use-auth'
import { exportData, importData, saveBackup } from './backup'
import { exportWorkoutCsv } from './csv-export'
import { ImportOutcome } from './ImportReviewDialog'
import { getSetting } from './settings-repo'

const SIGNED_OUT_STORAGE: Record<PersistenceStatus, string> = {
  granted: "This browser won't clear GetStrong's data on its own.",
  'not-granted': 'This browser may clear GetStrong’s data if the device runs low on space.',
  unsupported: "This browser doesn't say whether it keeps GetStrong's data.",
}

function StorageNote({ isSignedIn }: { isSignedIn: boolean }) {
  const [status, setStatus] = useState<PersistenceStatus | null>(null)

  useEffect(() => {
    void getPersistenceStatus().then(setStatus)
  }, [])

  async function handleAskAgain() {
    await requestPersistentStorage()
    setStatus(await getPersistenceStatus())
  }

  if (!status || isSignedIn) return null
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">{SIGNED_OUT_STORAGE[status]}</p>
      {status === 'not-granted' && (
        <button type="button" onClick={() => void handleAskAgain()} className="self-start text-sm font-semibold text-primary min-h-11">
          Ask the browser to keep it
        </button>
      )}
    </div>
  )
}

/** Backup files, CSV export and storage status, worded for whether the account already backs everything up. */
export default function DataSection({ actionButtonClass }: { actionButtonClass: string }) {
  const auth = useAuth()
  const isSignedIn = auth.status === 'signedIn'
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)
  const [outcome, setOutcome] = useState<{ lines?: string[]; error?: string } | null>(null)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const json = await file.text()
    const isConfirmed = await confirmAction({
      title: 'Replace all data?',
      message: isSignedIn ? 'This replaces all workouts on this device and in your account.' : 'This replaces all workouts on this device.',
      confirmLabel: 'Import backup',
    })
    if (!isConfirmed) return
    try {
      const counts = await importData(db, json)
      setOutcome({ lines: [`${counts.sessions} ${counts.sessions === 1 ? 'workout' : 'workouts'} restored`, `${counts.exercises} exercises restored`] })
    } catch (error) {
      setOutcome({ error: error instanceof Error ? error.message : 'Import failed' })
    }
  }

  async function handleExport() {
    try {
      await saveBackup(await exportData(db))
    } catch {
      setMessage({ text: "Couldn't export the backup — please try again.", isError: true })
    }
  }

  async function handleCsvExport() {
    try {
      await exportWorkoutCsv(db, await getSetting<WeightUnit>(db, 'unit', 'kg'))
    } catch {
      setMessage({ text: "Couldn't export the CSV — please try again.", isError: true })
    }
  }

  return (
    <section aria-label="Your data" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Your data</h2>
      <p className="text-sm text-muted-foreground">
        {isSignedIn
          ? 'Your workouts are backed up to your account. You can also save a copy as a file.'
          : 'Your workouts are only on this device. Sign in above to back them up automatically, or save a backup file now and then.'}
      </p>
      <StorageNote isSignedIn={isSignedIn} />
      <button type="button" className={actionButtonClass} onClick={() => void handleExport()}>
        Export backup
      </button>
      <button type="button" className={actionButtonClass} onClick={() => void handleCsvExport()}>
        Export workouts as CSV
      </button>
      <label className={cn(actionButtonClass, 'cursor-pointer')}>
        Import backup
        <input type="file" accept="application/json,.json" onChange={(event) => void handleFile(event)} className="sr-only" />
      </label>
      {message && <p role={message.isError ? 'alert' : 'status'}>{message.text}</p>}
      {outcome && <ImportOutcome lines={outcome.lines} error={outcome.error} onClose={() => setOutcome(null)} />}
    </section>
  )
}
