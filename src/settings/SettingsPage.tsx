import { useLiveQuery } from 'dexie-react-hooks'
import { confirmAction } from '@/lib/confirm-action'
import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react'
import { db } from '@/db/db'
import { getPersistenceStatus, requestPersistentStorage, type PersistenceStatus } from '@/db/storage-persist'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { THEMES, type ThemeName } from '@/theme/themes'
import { useTheme } from '@/theme/use-theme'
import { exportData, importData, saveBackup } from './backup'
import AccountSection from './AccountSection'
import ImportOtherAppSection from './ImportOtherAppSection'
import InstallAppSection from './InstallAppSection'
import RestPushSection from './RestPushSection'
import { exportWorkoutCsv } from './csv-export'
import { getSetting, setSetting } from './settings-repo'
import { DEFAULT_WEEKLY_GOAL, WEEKLY_GOAL_KEY } from '@/xp/load-xp'
import { SwitchRow } from '@/components/SwitchRow'
import { WATER_INTERVAL_MIN, WATER_REMINDER_SETTING } from '@/session/water-reminder'
import { BackButton } from '@/components/BackButton'
import { formatDuration } from '@/lib/parse-number'
import { DEFAULT_REST_SETTING, getDefaultRest, REST_OPTIONS } from '@/rest-timer/rest-options'

const STORAGE_MESSAGES: Record<PersistenceStatus, string> = {
  granted: "Storage is persistent — your data won't be cleared automatically.",
  'not-granted': 'Storage is not persistent yet. The browser may clear data if space runs low.',
  unsupported: "This browser doesn't report storage persistence.",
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
        onChange={(event) => void setSetting(db, DEFAULT_REST_SETTING, Number(event.target.value))}
        className="min-h-11 rounded-lg border border-border bg-card px-3"
      >
        {REST_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {formatDuration(option)}
          </option>
        ))}
      </select>
    </label>
  )
}

const WEEKLY_GOAL_OPTIONS = [1, 2, 3, 4, 5, 6, 7]

function WeeklyGoalSelect({ goal }: { goal: number }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="flex flex-col">
        Weekly goal
        <span className="text-sm text-muted-foreground">Workouts a week for your week streak and its bonus XP.</span>
      </span>
      <select
        value={goal}
        onChange={(event) => void setSetting(db, WEEKLY_GOAL_KEY, Number(event.target.value))}
        className="min-h-11 rounded-lg border border-border bg-card px-3"
      >
        {WEEKLY_GOAL_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option} a week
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
    const isConfirmed = await confirmAction({ title: 'Replace all data?', message: 'Importing replaces all data on this device.', confirmLabel: 'Import backup' })
    if (!isConfirmed) return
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
    restSeconds: await getDefaultRest(db),
    showRpe: await getSetting<boolean>(db, 'showRpe', false),
    hasWaterReminders: await getSetting<boolean>(db, WATER_REMINDER_SETTING, true),
    weeklyGoal: await getSetting<number>(db, WEEKLY_GOAL_KEY, DEFAULT_WEEKLY_GOAL),
  }), [])
  if (preferences === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <BackButton fallback="/profile" label="Profile" />
      <h1 className="text-2xl font-bold">Settings</h1>
      <AccountSection />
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
        <WeeklyGoalSelect goal={preferences.weeklyGoal} />
        <SwitchRow
          label="Track RPE"
          description="RPE means how hard a set felt. Adds a column to rate each set: 10 = nothing left, 8 = two more reps left."
          isOn={preferences.showRpe}
          onChange={(isOn) => void setSetting(db, 'showRpe', isOn)}
        />
        <SwitchRow
          label="Water reminders"
          description={`A nudge to drink every ${WATER_INTERVAL_MIN} minutes of a workout. You can also mute it in a single workout.`}
          isOn={preferences.hasWaterReminders}
          onChange={(isOn) => void setSetting(db, WATER_REMINDER_SETTING, isOn)}
        />
      </Section>
      <Section title="Rest timer">
        <RestDefaultSelect seconds={preferences.restSeconds} />
        <RestPushSection />
      </Section>
      <BackupSection />
      <Section title="Import from another app">
        <ImportOtherAppSection actionButtonClass={actionButtonClass} />
      </Section>
      <StorageSection />
    </main>
  )
}
