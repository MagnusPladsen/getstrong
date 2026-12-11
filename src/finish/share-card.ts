import { formatDurationMinutes, formatSessionDay, formatVolume } from '@/history/format-session'
import type { WeightUnit } from '@/lib/units'
import type { SessionDetail } from '@/session/session-repo'
import { isCompletedSet } from '@/xp/xp-engine'
import type { FinishData } from './finish-data'

const MAX_EXERCISES = 6

export interface ShareCardContent {
  title: string
  date: string
  stats: { label: string; value: string }[]
  /** Exercise names that set a personal record. */
  records: string[]
  /** "Bench Press · 3 sets", in workout order. */
  exercises: string[]
  moreExercises: number
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

/** What the share image says about one finished workout. */
export function buildShareCardContent(data: FinishData, detail: SessionDetail, unit: WeightUnit): ShareCardContent {
  const done = detail.exercises
    .map((entry) => ({ name: entry.exercise.name, sets: entry.sets.filter((set) => isCompletedSet(set) && set.kind !== 'warmup').length }))
    .filter((entry) => entry.sets > 0)
  return {
    title: data.session.name,
    date: formatSessionDay(data.session.startedAt),
    stats: [
      { label: 'Time', value: formatDurationMinutes(data.totals.durationMs) },
      { label: 'Volume', value: formatVolume(data.totals.volumeKg, unit) },
      { label: 'Sets', value: String(data.totals.sets) },
    ],
    records: data.workoutXp.records.map((record) => record.exercise.name),
    exercises: done.slice(0, MAX_EXERCISES).map((entry) => `${entry.name} · ${plural(entry.sets, 'set')}`),
    moreExercises: Math.max(0, done.length - MAX_EXERCISES),
  }
}

export function shareCardFileName(content: ShareCardContent): string {
  const slug = content.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'workout'
  return `getstrong-${slug}.png`
}
