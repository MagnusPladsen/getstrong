import { useEffect, useState, type ChangeEvent } from 'react'
import { db } from '@/db/db'
import { getPersistenceStatus, requestPersistentStorage, type PersistenceStatus } from '@/db/storage-persist'
import { confirmAction } from '@/lib/confirm-action'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { useAuth } from '@/sync/use-auth'
import { t, type TranslationKey } from '@/i18n/translate'
import { exportData, importData, saveBackup } from './backup'
import { exportWorkoutCsv } from './csv-export'
import { ImportOutcome } from './ImportReviewDialog'
import { getSetting } from './settings-repo'

const SIGNED_OUT_STORAGE: Record<PersistenceStatus, TranslationKey> = {
  granted: 'settings.storage.granted',
  'not-granted': 'settings.storage.notGranted',
  unsupported: 'settings.storage.unsupported',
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
      <p className="text-sm text-muted-foreground">{t(SIGNED_OUT_STORAGE[status])}</p>
      {status === 'not-granted' && (
        <button type="button" onClick={() => void handleAskAgain()} className="self-start text-sm font-semibold text-primary min-h-11">
          {t('settings.storage.askAgain')}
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
      title: t('settings.data.replaceTitle'),
      message: isSignedIn ? t('settings.data.replaceSignedIn') : t('settings.data.replaceSignedOut'),
      confirmLabel: t('settings.data.importBackup'),
    })
    if (!isConfirmed) return
    try {
      const counts = await importData(db, json)
      setOutcome({
        lines: [
          t('settings.data.workoutsRestored', { count: counts.sessions }),
          t('settings.data.exercisesRestored', { count: counts.exercises }),
        ],
      })
    } catch (error) {
      setOutcome({ error: error instanceof Error ? error.message : t('settings.data.importFailed') })
    }
  }

  async function handleExport() {
    try {
      await saveBackup(await exportData(db))
    } catch {
      setMessage({ text: t('settings.data.exportBackupFailed'), isError: true })
    }
  }

  async function handleCsvExport() {
    try {
      await exportWorkoutCsv(db, await getSetting<WeightUnit>(db, 'unit', 'kg'))
    } catch {
      setMessage({ text: t('settings.data.exportCsvFailed'), isError: true })
    }
  }

  return (
    <section aria-label={t('settings.data.title')} className="flex flex-col gap-3">
      <h3 className="font-semibold">{t('settings.data.title')}</h3>
      <p className="text-sm text-muted-foreground">
        {isSignedIn ? t('settings.data.signedIn') : t('settings.data.signedOut')}
      </p>
      <StorageNote isSignedIn={isSignedIn} />
      <button type="button" className={actionButtonClass} onClick={() => void handleExport()}>
        {t('settings.data.exportBackup')}
      </button>
      <button type="button" className={actionButtonClass} onClick={() => void handleCsvExport()}>
        {t('settings.data.exportCsv')}
      </button>
      <label className={cn(actionButtonClass, 'cursor-pointer')}>
        {t('settings.data.importBackup')}
        <input type="file" accept="application/json,.json" onChange={(event) => void handleFile(event)} className="sr-only" />
      </label>
      <p className="text-sm text-muted-foreground">{t('settings.data.filesHint')}</p>
      {message && <p role={message.isError ? 'alert' : 'status'}>{message.text}</p>}
      {outcome && <ImportOutcome lines={outcome.lines} error={outcome.error} onClose={() => setOutcome(null)} />}
    </section>
  )
}
