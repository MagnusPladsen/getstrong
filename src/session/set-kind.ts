import type { SetEntry, SetKind } from '@/db/types'

export const SET_KIND_LABELS: Record<SetKind, string> = {
  warmup: 'Warm-up',
  normal: 'Normal',
  drop: 'Drop set',
  failure: 'To failure',
}

const KIND_BADGES: Partial<Record<SetKind, string>> = { warmup: 'W', drop: 'D', failure: 'F' }

export function getSetKind(set: SetEntry): SetKind {
  return set.kind ?? 'normal'
}

export function buildSetBadges(sets: SetEntry[]): string[] {
  let workingNumber = 0
  return sets.map((set) => {
    if (set.kind !== 'warmup') workingNumber += 1
    return KIND_BADGES[getSetKind(set)] ?? String(workingNumber)
  })
}
