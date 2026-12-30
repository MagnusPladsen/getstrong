import { formatEquipmentLabel, formatMuscleLabel, formatSubgroupLabel } from '@/exercises/muscles'
import { MUSCLES, type Muscle } from '@/db/types'
import { t } from '@/i18n/translate'
import type { MuscleLabel } from './splits'
import type { SuggestContext, SuggestReason } from './suggest'

function isMuscle(label: MuscleLabel): label is Muscle {
  return MUSCLES.some((muscle) => muscle === label)
}

/** "Quads" and "Core" as the filter chips call them. A muscle that shares its name with a group (chest) reads the same either way. */
function muscleName(label: MuscleLabel): string {
  return isMuscle(label) ? formatSubgroupLabel(label) : formatMuscleLabel(label)
}

/** The few words under a suggested exercise that say why it is there. */
export function reasonText(reason: SuggestReason, context: SuggestContext['kind']): string {
  switch (reason.key) {
    case 'usuallyWith':
    case 'usuallyAfter':
    case 'lastTime':
    case 'startOf':
    case 'oftenIn':
      return t(`session.suggest.reasons.${reason.key}`, { name: reason.name })
    case 'missing':
      return t(context === 'template' ? 'session.suggest.reasons.missingTemplate' : 'session.suggest.reasons.missing', { muscle: muscleName(reason.muscle) })
    case 'another':
    case 'staple':
    case 'sameMuscle':
      return t(`session.suggest.reasons.${reason.key}`, { muscle: muscleName(reason.muscle) })
    case 'sameMoveWith':
    case 'closeWith':
      return t(`session.suggest.reasons.${reason.key}`, { equipment: formatEquipmentLabel(reason.equipment) })
    default:
      return t(`session.suggest.reasons.${reason.key}`)
  }
}
