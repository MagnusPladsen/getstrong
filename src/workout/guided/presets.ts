import { intlLocale, t } from '@/i18n/translate'
import { GUIDED_TARGETS, type GuidedTarget } from './exercise-traits'

export const PRESET_IDS = ['full', 'upper', 'lower', 'push', 'pull'] as const
export type PresetId = (typeof PRESET_IDS)[number]

/** The ready sets of areas offered as quick picks. */
export const PRESET_TARGETS: Readonly<Record<PresetId, readonly GuidedTarget[]>> = {
  full: GUIDED_TARGETS,
  upper: ['chest', 'back', 'shoulders', 'biceps', 'triceps'],
  lower: ['legs', 'glutes'],
  push: ['chest', 'shoulders', 'triceps'],
  pull: ['back', 'biceps'],
}

/** The quick pick that is exactly these areas, if any. */
export function matchingPreset(targets: ReadonlySet<GuidedTarget>): PresetId | undefined {
  return PRESET_IDS.find((id) => PRESET_TARGETS[id].length === targets.size && PRESET_TARGETS[id].every((target) => targets.has(target)))
}

/** The chosen areas in the app's fixed order. */
export function orderedTargets(targets: ReadonlySet<GuidedTarget>): GuidedTarget[] {
  return GUIDED_TARGETS.filter((target) => targets.has(target))
}

const MAX_NAMED_TARGETS = 3

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase(intlLocale()) + text.slice(1)
}

/** The chosen areas as running text: "chest, shoulders and triceps". */
export function listTargets(targets: readonly GuidedTarget[]): string {
  const names = targets.map((target) => t(`workout.guided.targets.${target}`).toLocaleLowerCase(intlLocale()))
  return new Intl.ListFormat(intlLocale(), { style: 'long', type: 'conjunction' }).format(names)
}

/** What the chosen areas are called in one line: the quick pick's name, or the areas written out. */
export function describeTargets(targets: ReadonlySet<GuidedTarget>): string {
  const preset = matchingPreset(targets)
  return preset ? t(`workout.guided.presets.${preset}`) : capitalize(listTargets(orderedTargets(targets)))
}

/** The name the workout gets: "Upper body", "Chest and triceps", or "Mixed workout" for a long hand-picked list. */
export function planName(targets: ReadonlySet<GuidedTarget>): string {
  if (matchingPreset(targets) || targets.size <= MAX_NAMED_TARGETS) return describeTargets(targets)
  return t('workout.guided.names.mixed')
}
