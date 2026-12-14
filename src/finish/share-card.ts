import { formatDurationMinutes, formatSessionDay, formatVolume } from '@/history/format-session'
import { t } from '@/i18n/translate'
import type { WeightUnit } from '@/lib/units'
import type { SessionDetail } from '@/session/session-repo'
import { workoutDisplayName } from '@/templates/template-display-name'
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

/** What the share image says about one finished workout. */
export function buildShareCardContent(data: FinishData, detail: SessionDetail, unit: WeightUnit): ShareCardContent {
  const done = detail.exercises
    .map((entry) => ({ name: entry.exercise.name, sets: entry.sets.filter((set) => isCompletedSet(set) && set.kind !== 'warmup').length }))
    .filter((entry) => entry.sets > 0)
  return {
    title: workoutDisplayName(data.session),
    date: formatSessionDay(data.session.startedAt),
    stats: [
      { label: t('finish.stats.time'), value: formatDurationMinutes(data.totals.durationMs) },
      { label: t('finish.stats.volume'), value: formatVolume(data.totals.volumeKg, unit) },
      { label: t('finish.stats.sets'), value: String(data.totals.sets) },
    ],
    records: data.workoutXp.records.map((record) => record.exercise.name),
    exercises: done.slice(0, MAX_EXERCISES).map((entry) => `${entry.name} · ${t('finish.muscles.sets', { count: entry.sets })}`),
    moreExercises: Math.max(0, done.length - MAX_EXERCISES),
  }
}

export function shareCardFileName(content: ShareCardContent): string {
  const slug = content.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'workout'
  return `getstrong-${slug}.png`
}
