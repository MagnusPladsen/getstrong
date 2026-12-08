import type { Muscle, MuscleGroup } from '@/db/types'

export const MUSCLE_TO_DIAGRAM: Record<Muscle, string[]> = {
  abdominals: ['abs', 'obliques'],
  abductors: ['abductors'],
  adductors: ['adductor'],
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
  shoulders: ['front-deltoids', 'back-deltoids'],
  traps: ['trapezius'],
  triceps: ['triceps'],
}

export const DIAGRAM_COLORS = {
  light: 'rgba(239, 68, 68, 0.3)',
  medium: 'rgba(239, 68, 68, 0.5)',
  full: '#EF4444',
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatMuscleLabel(value: Muscle | MuscleGroup): string {
  return capitalize(value.replace('_', ' '))
}
