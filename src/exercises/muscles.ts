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

export const DIAGRAM_COLORS = {
  body: 'color-mix(in srgb, var(--foreground) 14%, transparent)',
  hair: 'color-mix(in srgb, var(--foreground) 26%, transparent)',
  outline: 'color-mix(in srgb, var(--foreground) 22%, transparent)',
  light: 'color-mix(in srgb, var(--gs-accent) 30%, transparent)',
  medium: 'color-mix(in srgb, var(--gs-accent) 55%, transparent)',
  full: 'var(--gs-accent)',
}

export const MUSCLE_SUBGROUPS: Partial<Record<MuscleGroup, Muscle[]>> = {
  arms: ['biceps', 'triceps', 'forearms'],
  back: ['lats', 'middle_back', 'lower_back', 'traps'],
  legs: ['quadriceps', 'hamstrings', 'glutes', 'calves'],
}

const SUBGROUP_LABELS: Partial<Record<Muscle, string>> = {
  lats: 'Lats',
  middle_back: 'Upper back',
  quadriceps: 'Quads',
}

export function formatSubgroupLabel(muscle: Muscle): string {
  return SUBGROUP_LABELS[muscle] ?? formatMuscleLabel(muscle)
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatMuscleLabel(value: Muscle | MuscleGroup): string {
  return capitalize(value.replace('_', ' '))
}

/** Capitalises stored equipment ("body only" → "Body only") for display. */
export function formatEquipmentLabel(equipment: string): string {
  return capitalize(equipment)
}
