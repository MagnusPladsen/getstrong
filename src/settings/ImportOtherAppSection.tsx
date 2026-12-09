import { useState, type ChangeEvent } from 'react'
import { db } from '@/db/db'
import { parseHevyCsv } from '@/import/hevy-csv'
import { importWorkouts, type ImportResult } from '@/import/import-workouts'
import type { ImportedWorkout, ImportSource } from '@/import/imported-workout'
import { parseStrongCsv } from '@/import/strong-csv'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { getSetting } from './settings-repo'

const SOURCES: { value: ImportSource; label: string; hint: string }[] = [
  { value: 'strong', label: 'Strong', hint: 'In Strong: Settings › Export data, then pick the CSV here.' },
  { value: 'hevy', label: 'Hevy', hint: 'In Hevy: Settings › Export & import data › Export workouts.' },
]

async function parseExport(source: ImportSource, text: string): Promise<ImportedWorkout[]> {
  if (source === 'hevy') return parseHevyCsv(text)
  return parseStrongCsv(text, await getSetting<WeightUnit>(db, 'unit', 'kg'))
}

function describeResult({ workouts, skipped, newExercises }: ImportResult): string {
  const parts = [`Imported ${workouts} ${workouts === 1 ? 'workout' : 'workouts'}`]
  if (skipped > 0) parts.push(`skipped ${skipped} already here`)
  if (newExercises > 0) parts.push(`added ${newExercises} new ${newExercises === 1 ? 'exercise' : 'exercises'}`)
  return `${parts.join(', ')}.`
}

export default function ImportOtherAppSection({ actionButtonClass }: { actionButtonClass: string }) {
  const [source, setSource] = useState<ImportSource>('strong')
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)
  const selected = SOURCES.find((entry) => entry.value === source) ?? SOURCES[0]

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    setMessage(null)
    try {
      const workouts = await parseExport(source, await file.text())
      if (workouts.length === 0) throw new Error('No workouts found in this file.')
      setMessage({ text: describeResult(await importWorkouts(db, workouts)), isError: false })
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Import failed', isError: true })
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex min-h-11 items-center justify-between gap-3">
        <span>Import workouts from</span>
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
      <p className="text-sm text-muted-foreground">{selected.hint} Your current data stays; workouts already here are skipped.</p>
      <label className={cn(actionButtonClass, 'cursor-pointer')}>
        Choose {selected.label} CSV
        <input type="file" accept="text/csv,.csv" onChange={(event) => void handleFile(event)} className="sr-only" />
      </label>
      {message && <p role={message.isError ? 'alert' : 'status'}>{message.text}</p>}
    </div>
  )
}
