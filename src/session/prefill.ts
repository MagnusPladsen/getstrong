import type { GetStrongDb } from '@/db/db'
import type { SetEntry, SetKind, SetType } from '@/db/types'
import { formatDuration } from '@/lib/parse-number'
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

export interface SetPlan {
  sets: number
  warmupSets: number
  durationSec?: number
}

export interface PlannedSet {
  kind?: SetKind
  values: PrefilledValues
}

const DEFAULT_SET_PLANS: Record<SetType, SetPlan> = {
  weight_reps: { sets: 4, warmupSets: 1 },
  bodyweight_reps: { sets: 4, warmupSets: 1 },
  time: { sets: 3, warmupSets: 0 },
  distance_time: { sets: 1, warmupSets: 0 },
  weight_distance: { sets: 3, warmupSets: 0 },
}

const WARMUP_RAMPS: { percent: number; reps: number }[][] = [
  [{ percent: 0.5, reps: 10 }],
  [
    { percent: 0.5, reps: 10 },
    { percent: 0.75, reps: 5 },
  ],
  [
    { percent: 0.4, reps: 10 },
    { percent: 0.6, reps: 6 },
    { percent: 0.8, reps: 3 },
  ],
]
const WARMUP_ROUNDING_KG = 2.5

export function defaultSetPlan(setType: SetType): SetPlan {
  return DEFAULT_SET_PLANS[setType]
}

function pickValues(set: SetEntry | undefined): PrefilledValues {
  if (!set) return {}
  const { weightKg, reps, durationSec, distanceM } = set
  return { weightKg, reps, durationSec, distanceM }
}

export function buildWarmupValues(workingWeightKg: number | undefined, index: number, count: number): PrefilledValues {
  const ramp = WARMUP_RAMPS[Math.min(count, WARMUP_RAMPS.length) - 1]
  const step = ramp?.[Math.min(index, ramp.length - 1)]
  if (!step || workingWeightKg === undefined || workingWeightKg <= 0) return {}
  const weightKg = Math.round((workingWeightKg * step.percent) / WARMUP_ROUNDING_KG) * WARMUP_ROUNDING_KG
  return { weightKg, reps: step.reps }
}

export function planSets(plan: SetPlan, previous: SetEntry[], isAssisted = false): PlannedSet[] {
  const previousWarmups = previous.filter((set) => set.kind === 'warmup')
  const previousWorking = previous.filter((set) => set.kind !== 'warmup')
  const warmupCount = Math.min(plan.warmupSets, plan.sets)
  const warmups = Array.from({ length: warmupCount }, (_, index) => ({
    kind: 'warmup' as const,
    values: previousWarmups[index]
      ? pickValues(previousWarmups[index])
      : isAssisted
        ? {}
        : buildWarmupValues(previousWorking[0]?.weightKg, index, warmupCount),
  }))
  const working = Array.from({ length: plan.sets - warmupCount }, (_, index) => ({
    kind: previousWorking[index]?.kind,
    values: pickValues(previousWorking[index] ?? previousWorking[previousWorking.length - 1]),
  }))
  const planned = [...warmups, ...working]
  if (plan.durationSec === undefined || previous.length > 0) return planned
  return planned.map((set) => ({ ...set, values: { ...set.values, durationSec: plan.durationSec } }))
}

function formatNumber(value: number): string {
  return String(value)
}

function formatWeight(weightKg: number, unit: WeightUnit): string {
  return formatNumber(kgToDisplay(weightKg, unit))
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

function formatWeightDistance(set: SetEntry, unit: WeightUnit): string {
  const parts: string[] = []
  if (set.weightKg !== undefined) parts.push(formatWeight(set.weightKg, unit))
  if (set.distanceM !== undefined) parts.push(`${set.distanceM} m`)
  return parts.length === 0 ? NO_PREVIOUS : parts.join(` ${TIMES} `)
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
    case 'weight_distance':
      return formatWeightDistance(set, unit)
  }
}
