import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react'
import { db } from '@/db/db'
import { getPersistenceStatus, requestPersistentStorage, type PersistenceStatus } from '@/db/storage-persist'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { THEMES, type ThemeName } from '@/theme/themes'
import { useTheme } from '@/theme/use-theme'
import { exportData, importData, saveBackup } from './backup'
import InstallAppSection from './InstallAppSection'
import RestPushSection from './RestPushSection'
import { exportWorkoutCsv } from './csv-export'
import { getSetting, setSetting } from './settings-repo'
import { BackButton } from '@/components/BackButton'

const REST_MIN_SEC = 30
const REST_MAX_SEC = 300
const REST_STEP_SEC = 15
const DEFAULT_REST_SEC = 90
const REST_OPTIONS = Array.from(
  { length: (REST_MAX_SEC - REST_MIN_SEC) / REST_STEP_SEC + 1 },
  (_, index) => REST_MIN_SEC + index * REST_STEP_SEC,
)

const STORAGE_MESSAGES: Record<PersistenceStatus, string> = {
  granted: "Storage is persistent — your data won't be cleared automatically.",
  'not-granted': 'Storage is not persistent yet. The browser may clear data if space runs low.',
  unsupported: "This browser doesn't report storage persistence.",
}

function formatRest(totalSeconds: number): string {
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

const actionButtonClass = 'flex min-h-11 items-center justify-center rounded-full border border-border px-4 font-medium'

function ThemePicker() {
  const { theme, setTheme } = useTheme()
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
      {(Object.keys(THEMES) as ThemeName[]).map((name) => {
        const { label, colors } = THEMES[name]
        return (
          <button
            key={name}
            type="button"
            aria-pressed={theme === name}
            onClick={() => setTheme(name)}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-xl border px-3',
              theme === name ? 'border-primary' : 'border-border',
            )}
          >
            <span
              aria-hidden="true"
              className="size-6 rounded-full border border-border"
              style={{ background: `linear-gradient(135deg, ${colors.bg} 50%, ${colors.accent} 50%)` }}
            />
            {label}
          </button>
        )
      })}
    </div>
  )
}

function UnitToggle({ unit }: { unit: WeightUnit }) {
  return (
    <div role="group" aria-label="Weight unit" className="flex gap-2">
      {(['kg', 'lb'] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={unit === option}
          onClick={() => void setSetting(db, 'unit', option)}
          className={cn(
            'min-h-11 flex-1 rounded-full border font-medium',
            unit === option ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
          )}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

function RestDefaultSelect({ seconds }: { seconds: number }) {
  return (
    <label className="flex items-center justify-between gap-3">
      Rest timer default
      <select
        value={seconds}
        onChange={(event) => void setSetting(db, 'restDefaultSec', Number(event.target.value))}
        className="min-h-11 rounded-lg border border-border bg-card px-3"
      >
        {REST_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {formatRest(option)}
          </option>
        ))}
      </select>
    </label>
  )
}

function BackupSection() {
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const json = await file.text()
    if (!window.confirm('This replaces all data on this device. Continue?')) return
    try {
      const counts = await importData(db, json)
      setMessage({ text: `Imported ${counts.sessions} workouts`, isError: false })
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Import failed', isError: true })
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
    <Section title="Backup">
      <p className="text-sm text-muted-foreground">Back up regularly — data lives only on this device.</p>
      <button type="button" className={actionButtonClass} onClick={handleExport}>
        Export backup
      </button>
      <button type="button" className={actionButtonClass} onClick={handleCsvExport}>
        Export workouts as CSV
      </button>
      <label className={cn(actionButtonClass, 'cursor-pointer')}>
        Import backup
        <input type="file" accept="application/json,.json" onChange={handleFile} className="sr-only" />
      </label>
      {message && <p role={message.isError ? 'alert' : 'status'}>{message.text}</p>}
    </Section>
  )
}

function StorageSection() {
  const [status, setStatus] = useState<PersistenceStatus | null>(null)

  useEffect(() => {
    void getPersistenceStatus().then(setStatus)
  }, [])

  async function handleAskAgain() {
    await requestPersistentStorage()
    setStatus(await getPersistenceStatus())
  }

  return (
    <Section title="Storage">
      {status && <p>{STORAGE_MESSAGES[status]}</p>}
      {status === 'not-granted' && (
        <button type="button" className={actionButtonClass} onClick={handleAskAgain}>
          Ask again
        </button>
      )}
    </Section>
  )
}

export default function SettingsPage() {
  const preferences = useLiveQuery(async () => ({
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    restSeconds: await getSetting<number>(db, 'restDefaultSec', DEFAULT_REST_SEC),
    showRpe: await getSetting<boolean>(db, 'showRpe', false),
  }), [])
  if (preferences === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <BackButton fallback="/profile" label="Profile" />
      <h1 className="text-2xl font-bold">Settings</h1>
      <Section title="Install app">
        <InstallAppSection actionButtonClass={actionButtonClass} />
      </Section>
      <Section title="Theme">
        <ThemePicker />
      </Section>
      <Section title="Units">
        <UnitToggle unit={preferences.unit} />
      </Section>
      <Section title="Workout">
        <label className="flex min-h-11 items-center justify-between gap-3">
          <span className="flex flex-col">
            Track RPE
            <span className="text-sm text-muted-foreground">How hard each set felt, from 6 to 10</span>
          </span>
          <input
            type="checkbox"
            checked={preferences.showRpe}
            onChange={(event) => void setSetting(db, 'showRpe', event.target.checked)}
            className="size-6 accent-primary"
          />
        </label>
      </Section>
      <Section title="Rest timer">
        <RestDefaultSelect seconds={preferences.restSeconds} />
        <RestPushSection actionButtonClass={actionButtonClass} />
      </Section>
      <BackupSection />
      <StorageSection />
    </main>
  )
}
