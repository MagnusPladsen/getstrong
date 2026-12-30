import type { GetStrongDb } from '@/db/db'
import type { SetEntry, SetKind, SetType, SetValues } from '@/db/types'
import { formatDuration } from '@/lib/parse-number'
import { kgToDisplay, type WeightUnit } from '@/lib/units'

const NO_PREVIOUS = '—'
const TIMES = '×'
/** Between distance and time in last time's numbers. The set table puts the two on a line each. */
export const PREVIOUS_PART_SEPARATOR = ' · '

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

export function buildPrefilledSet(previous: SetEntry[], current: SetEntry[], index: number): SetValues {
  const source = previous[index] ?? current[current.length - 1]
  if (!source) return {}
  const { weightKg, reps, durationSec, distanceM } = source
  return { weightKg, reps, durationSec, distanceM }
}

export interface SetPlan {
  sets: number
  warmupSets: number
  durationSec?: number
  /** Reps to fill into the working sets of an exercise that has never been done, e.g. from a suggested plan. */
  reps?: number
}

export interface PlannedSet {
  kind?: SetKind
  values: SetValues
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

function pickValues(set: SetEntry | undefined): SetValues {
  if (!set) return {}
  const { weightKg, reps, durationSec, distanceM } = set
  return { weightKg, reps, durationSec, distanceM }
}

export function buildWarmupValues(workingWeightKg: number | undefined, index: number, count: number): SetValues {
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
  if (previous.length > 0) return planned
  if (plan.durationSec !== undefined) return planned.map((set) => ({ ...set, values: { ...set.values, durationSec: plan.durationSec } }))
  if (plan.reps === undefined) return planned
  // Target reps are for the working sets. An exercise that is all warm-up (jumping jacks before lifting) has no others, so they go there.
  const isAllWarmup = warmupCount === plan.sets
  return planned.map((set) => (set.kind === 'warmup' && !isAllWarmup ? set : { ...set, values: { ...set.values, reps: plan.reps } }))
}

function formatNumber(value: number): string {
  return String(value)
}

interface FormatOptions {
  /** Adds "kg" or "lb" after weights, for places without a unit column. */
  isShowingUnit?: boolean
}

function formatWeight(weightKg: number, unit: WeightUnit, options: FormatOptions = {}): string {
  const weight = formatNumber(kgToDisplay(weightKg, unit))
  return options.isShowingUnit ? `${weight} ${unit}` : weight
}

function formatWeightReps(set: SetEntry, unit: WeightUnit, options: FormatOptions): string {
  const weight = set.weightKg === undefined ? undefined : formatWeight(set.weightKg, unit, options)
  if (weight !== undefined && set.reps !== undefined) return `${weight} ${TIMES} ${set.reps}`
  if (weight !== undefined) return weight
  return set.reps === undefined ? NO_PREVIOUS : `${TIMES} ${set.reps}`
}

function formatBodyweight(set: SetEntry, unit: WeightUnit, options: FormatOptions): string {
  if (set.reps === undefined) return NO_PREVIOUS
  if (set.weightKg === undefined || set.weightKg <= 0) return `${TIMES} ${set.reps}`
  return `+${formatWeight(set.weightKg, unit, options)} ${TIMES} ${set.reps}`
}

function formatDistanceTime(set: SetEntry): string {
  const parts: string[] = []
  if (set.distanceM !== undefined) parts.push(`${(set.distanceM / 1000).toFixed(1)} km`)
  if (set.durationSec !== undefined) parts.push(formatDuration(set.durationSec))
  return parts.length === 0 ? NO_PREVIOUS : parts.join(PREVIOUS_PART_SEPARATOR)
}

function formatWeightDistance(set: SetEntry, unit: WeightUnit, options: FormatOptions): string {
  const parts: string[] = []
  if (set.weightKg !== undefined) parts.push(formatWeight(set.weightKg, unit, options))
  if (set.distanceM !== undefined) parts.push(`${set.distanceM} m`)
  return parts.length === 0 ? NO_PREVIOUS : parts.join(` ${TIMES} `)
}

export function formatPrevious(set: SetEntry | undefined, setType: SetType, unit: WeightUnit, options: FormatOptions = {}): string {
  if (!set) return NO_PREVIOUS
  switch (setType) {
    case 'weight_reps':
      return formatWeightReps(set, unit, options)
    case 'bodyweight_reps':
      return formatBodyweight(set, unit, options)
    case 'time':
      return set.durationSec === undefined ? NO_PREVIOUS : formatDuration(set.durationSec)
    case 'distance_time':
      return formatDistanceTime(set)
    case 'weight_distance':
      return formatWeightDistance(set, unit, options)
  }
}
