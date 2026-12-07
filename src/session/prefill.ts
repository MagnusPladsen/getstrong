import type { GetStrongDb } from '@/db/db'
import type { SetEntry, SetType } from '@/db/types'
import { kgToDisplay, type WeightUnit } from '@/lib/units'

export type PrefilledValues = Pick<SetEntry, 'weightKg' | 'reps' | 'durationSec' | 'distanceM'>

const NO_PREVIOUS = '—'
const TIMES = '×'
const SEPARATOR = '·'

export async function getPreviousSets(
  db: GetStrongDb,
  exerciseId: string,
  beforeSessionId?: string,
): Promise<SetEntry[]> {
  const doneSets = (await db.sets.where('exerciseId').equals(exerciseId).toArray()).filter(
    (set) => set.done && set.sessionId !== beforeSessionId,
  )
  const sessionIds = [...new Set(doneSets.map((set) => set.sessionId))]
  const sessions = await db.sessions.bulkGet(sessionIds)
  const latest = sessions
    .filter((session) => session?.endedAt !== undefined)
    .reduce((best, session) => (best && best.startedAt >= session!.startedAt ? best : session), undefined)
  if (!latest) return []
  return doneSets.filter((set) => set.sessionId === latest.id).sort((first, second) => first.order - second.order)
}

export function buildPrefilledSet(previous: SetEntry[], current: SetEntry[], index: number): PrefilledValues {
  const source = previous[index] ?? current[current.length - 1]
  if (!source) return {}
  const { weightKg, reps, durationSec, distanceM } = source
  return { weightKg, reps, durationSec, distanceM }
}

function formatNumber(value: number): string {
  return String(value)
}

function formatWeight(weightKg: number, unit: WeightUnit): string {
  return formatNumber(kgToDisplay(weightKg, unit))
}

function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  if (hours === 0) return `${minutes}:${seconds}`
  return `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
}

function formatWeightReps(set: SetEntry, unit: WeightUnit): string {
  const weight = set.weightKg === undefined ? undefined : formatWeight(set.weightKg, unit)
  if (weight !== undefined && set.reps !== undefined) return `${weight} ${TIMES} ${set.reps}`
  if (weight !== undefined) return weight
  return set.reps === undefined ? NO_PREVIOUS : `${TIMES} ${set.reps}`
}

function formatBodyweight(set: SetEntry, unit: WeightUnit): string {
  if (set.reps === undefined) return NO_PREVIOUS
  if (set.weightKg === undefined || set.weightKg <= 0) return `${TIMES} ${set.reps}`
  return `+${formatWeight(set.weightKg, unit)} ${TIMES} ${set.reps}`
}

function formatDistanceTime(set: SetEntry): string {
  const parts: string[] = []
  if (set.distanceM !== undefined) parts.push(`${(set.distanceM / 1000).toFixed(1)} km`)
  if (set.durationSec !== undefined) parts.push(formatDuration(set.durationSec))
  return parts.length === 0 ? NO_PREVIOUS : parts.join(` ${SEPARATOR} `)
}

export function formatPrevious(set: SetEntry | undefined, setType: SetType, unit: WeightUnit): string {
  if (!set) return NO_PREVIOUS
  switch (setType) {
    case 'weight_reps':
      return formatWeightReps(set, unit)
    case 'bodyweight_reps':
      return formatBodyweight(set, unit)
    case 'time':
      return set.durationSec === undefined ? NO_PREVIOUS : formatDuration(set.durationSec)
    case 'distance_time':
      return formatDistanceTime(set)
  }
}
