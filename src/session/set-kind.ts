import type { SetEntry, SetKind } from '@/db/types'
import { t } from '@/i18n/translate'

export function setKindLabel(kind: SetKind): string {
  return t(`session.setKind.${kind}`)
}

function kindBadge(kind: SetKind): string | undefined {
  return kind === 'normal' ? undefined : t(`session.setBadge.${kind}`)
}

export function getSetKind(set: SetEntry): SetKind {
  return set.kind ?? 'normal'
}

export function buildSetBadges(sets: SetEntry[]): string[] {
  let workingNumber = 0
  return sets.map((set) => {
    if (set.kind !== 'warmup') workingNumber += 1
    return kindBadge(getSetKind(set)) ?? String(workingNumber)
  })
}
