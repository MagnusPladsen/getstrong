import { t } from '@/i18n/translate'
import type { WeightUnit } from '@/lib/units'
import { formatPrevious } from '@/session/prefill'
import { calculateVolumeKg, type SessionDetail } from '@/session/session-repo'
import { buildSetBadges } from '@/session/set-kind'
import { workoutDisplayName } from '@/templates/template-display-name'
import { formatDurationMinutes, formatSessionDay, formatVolume } from './format-session'

/** Plain-text recap of a finished workout for sharing in a message. */
export function buildWorkoutSummary(detail: SessionDetail, unit: WeightUnit): string {
  const { session } = detail
  const durationMs = (session.endedAt ?? session.startedAt) - session.startedAt
  const lines = [
    workoutDisplayName(session),
    `${formatSessionDay(session.startedAt)} · ${formatDurationMinutes(durationMs)} · ${formatVolume(calculateVolumeKg(detail.exercises), unit)}`,
  ]
  for (const { exercise, sets } of detail.exercises) {
    const doneSets = sets.filter((set) => set.done)
    if (doneSets.length === 0) continue
    const badges = buildSetBadges(doneSets)
    lines.push('', exercise.name, ...doneSets.map((set, index) => `${badges[index]}. ${formatPrevious(set, exercise.setType, unit)}`))
  }
  if (session.comment.trim()) lines.push('', session.comment.trim())
  lines.push('', t('history.summary.footer'))
  return lines.join('\n')
}
