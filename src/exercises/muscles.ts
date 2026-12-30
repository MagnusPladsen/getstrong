import type { Messages } from '@/i18n/messages/en'
import { messages } from '@/i18n/translate'
import type { Muscle, MuscleGroup } from '@/db/types'

export const MUSCLE_TO_DIAGRAM: Record<Muscle, string[]> = {
  abdominals: ['abs', 'obliques'],
  abductors: ['gluteal'],
  adductors: ['adductors'],
  biceps: ['biceps'],
  calves: ['calves'],
  chest: ['chest'],
  forearms: ['forearm'],
  glutes: ['gluteal'],
  hamstrings: ['hamstring'],
  lats: ['upper-back'],
  lower_back: ['lower-back'],
  middle_back: ['upper-back'],
  neck: ['neck'],
  quadriceps: ['quadriceps'],
  shoulders: ['deltoids'],
  traps: ['trapezius'],
  triceps: ['triceps'],
}

/**
 * How much of the text or accent colour each diagram shade mixes over the card behind it.
 * Kept as numbers so the contrast test can work out the real colours per theme.
 */
export const DIAGRAM_SHARES = { body: 0.15, hair: 0.28, outline: 0.3, light: 0.42, medium: 0.68, hatchBase: 0.2 }

const mixOver = (color: string, share: number) => `color-mix(in srgb, ${color} ${Math.round(share * 100)}%, transparent)`

export const DIAGRAM_COLORS = {
  body: mixOver('var(--foreground)', DIAGRAM_SHARES.body),
  hair: mixOver('var(--foreground)', DIAGRAM_SHARES.hair),
  outline: mixOver('var(--foreground)', DIAGRAM_SHARES.outline),
  light: mixOver('var(--gs-accent)', DIAGRAM_SHARES.light),
  medium: mixOver('var(--gs-accent)', DIAGRAM_SHARES.medium),
  full: 'var(--gs-accent)',
  /** The pale fill under the stripes of a hatched (secondary) muscle. */
  hatchBase: mixOver('var(--gs-accent)', DIAGRAM_SHARES.hatchBase),
}

export const MUSCLE_SUBGROUPS: Partial<Record<MuscleGroup, Muscle[]>> = {
  arms: ['biceps', 'triceps', 'forearms'],
  back: ['lats', 'middle_back', 'lower_back', 'traps'],
  legs: ['quadriceps', 'hamstrings', 'glutes', 'calves'],
}

/** Subgroup chips use shorter names for a few muscles, e.g. "Quads". */
export function formatSubgroupLabel(muscle: Muscle): string {
  const subgroups: Partial<Record<Muscle, string>> = messages().exercises.subgroups
  return subgroups[muscle] ?? formatMuscleLabel(muscle)
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatMuscleLabel(value: Muscle | MuscleGroup): string {
  const { muscles, groups } = messages().exercises
  const labels: Partial<Record<Muscle | MuscleGroup, string>> = { ...muscles, ...groups }
  return labels[value] ?? capitalize(value.replace('_', ' '))
}

type EquipmentKey = keyof Messages['exercises']['equipmentNames']

/** Equipment values stored on built-in exercises, mapped to their message keys. */
const EQUIPMENT_KEYS: Readonly<Record<string, EquipmentKey>> = {
  bands: 'bands',
  barbell: 'barbell',
  'body only': 'bodyweight',
  cable: 'cable',
  dumbbell: 'dumbbell',
  'e-z curl bar': 'ezBar',
  kettlebells: 'kettlebell',
  machine: 'machine',
  other: 'otherEquipment',
}

/** The equipment values a new exercise can pick from, most common first. */
export const BUILT_IN_EQUIPMENT: readonly string[] = ['barbell', 'dumbbell', 'machine', 'cable', 'body only', 'kettlebells', 'bands', 'e-z curl bar', 'other']

/** Names for the built-in equipment in the active language; custom equipment is shown as typed, capitalised. */
export function formatEquipmentLabel(equipment: string): string {
  const key = Object.hasOwn(EQUIPMENT_KEYS, equipment) ? EQUIPMENT_KEYS[equipment] : undefined
  return key ? messages().exercises.equipmentNames[key] : capitalize(equipment)
}
