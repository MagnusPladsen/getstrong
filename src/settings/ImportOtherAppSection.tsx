import { useState, type ChangeEvent } from 'react'
import { db } from '@/db/db'
import { parseHevyCsv } from '@/import/hevy-csv'
import { importWorkouts, planImport, type ImportOptions, type ImportPlan, type ImportResult } from '@/import/import-workouts'
import type { ImportedWorkout, ImportSource } from '@/import/imported-workout'
import { parseStrongCsv } from '@/import/strong-csv'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { ImportOutcome, ImportReview } from './ImportReviewDialog'
import { resultLines } from './import-result-lines'
import { getSetting } from './settings-repo'
import { t, type TranslationKey } from '@/i18n/translate'

const SOURCES: { value: ImportSource; label: string; hint: TranslationKey }[] = [
  { value: 'strong', label: 'Strong', hint: 'settings.importOtherApp.strongHint' },
  { value: 'hevy', label: 'Hevy', hint: 'settings.importOtherApp.hevyHint' },
]

async function parseExport(source: ImportSource, text: string): Promise<ImportedWorkout[]> {
  if (source === 'hevy') return parseHevyCsv(text)
  return parseStrongCsv(text, await getSetting<WeightUnit>(db, 'unit', 'kg'))
}

type ImportStep =
  | { kind: 'idle' }
  | { kind: 'review'; workouts: ImportedWorkout[]; plan: ImportPlan }
  | { kind: 'done'; result: ImportResult }
  | { kind: 'failed'; error: string }

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : t('settings.importOtherApp.failed')
}

export default function ImportOtherAppSection({ actionButtonClass }: { actionButtonClass: string }) {
  const [source, setSource] = useState<ImportSource>('strong')
  const [step, setStep] = useState<ImportStep>({ kind: 'idle' })
  const selected = SOURCES.find((entry) => entry.value === source) ?? SOURCES[0]

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      const workouts = await parseExport(source, await file.text())
      if (workouts.length === 0) throw new Error(t('settings.importOtherApp.noWorkouts'))
      setStep({ kind: 'review', workouts, plan: await planImport(db, workouts) })
    } catch (error) {
      setStep({ kind: 'failed', error: errorText(error) })
    }
  }

  async function handleImport(workouts: ImportedWorkout[], options: ImportOptions) {
    try {
      setStep({ kind: 'done', result: await importWorkouts(db, workouts, options) })
    } catch (error) {
      setStep({ kind: 'failed', error: errorText(error) })
    }
  }

  const close = () => setStep({ kind: 'idle' })

  return (
    <div className="flex flex-col gap-2">
      <label className="flex min-h-11 items-center justify-between gap-3">
        <span>{t('settings.importOtherApp.source')}</span>
        <select
          value={source}
          onChange={(event) => setSource(event.target.value as ImportSource)}
          className="min-h-11 rounded-lg border border-border bg-card px-3"
        >
          {SOURCES.map((entry) => (
            <option key={entry.value} value={entry.value}>
              {entry.label}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm text-muted-foreground">{t(selected.hint)} {t('settings.importOtherApp.reviewNote')}</p>
      <label className={cn(actionButtonClass, 'cursor-pointer')}>
        {t('settings.importOtherApp.choose', { app: selected.label })}
        <input type="file" accept="text/csv,.csv" onChange={(event) => void handleFile(event)} className="sr-only" />
      </label>
      {step.kind === 'review' && (
        <ImportReview
          sourceLabel={selected.label}
          workoutTotal={step.workouts.length}
          plan={step.plan}
          onImport={(options) => void handleImport(step.workouts, options)}
          onCancel={close}
        />
      )}
      {step.kind === 'done' && <ImportOutcome lines={resultLines(step.result)} onClose={close} />}
      {step.kind === 'failed' && <ImportOutcome error={step.error} onClose={close} />}
    </div>
  )
}
