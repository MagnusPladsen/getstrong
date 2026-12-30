import type { GetStrongDb } from '@/db/db'
import { getSetting, setSetting } from '@/settings/settings-repo'
import type { GuidedEquipment, GuidedLevel } from './exercise-traits'
import type { GuidedMinutes } from './generator'

/** Stays on the device: a level is personal, but equipment depends on where this phone is used. */
export const GUIDED_SETTING = 'guidedStart'

export const GUIDED_LEVELS: readonly GuidedLevel[] = ['beginner', 'intermediate', 'advanced']
export const GUIDED_MINUTES: readonly GuidedMinutes[] = [30, 45, 60]
export const GUIDED_EQUIPMENT: readonly GuidedEquipment[] = ['gym', 'dumbbells', 'bodyweight']

export interface GuidedFit {
  level: GuidedLevel
  minutes: GuidedMinutes
  equipment: GuidedEquipment
}

/** What a first-time person sees chosen: the careful level, a normal session, a normal gym. */
export const DEFAULT_GUIDED_FIT: GuidedFit = { level: 'beginner', minutes: 45, equipment: 'gym' }

function pick<Value>(options: readonly Value[], stored: unknown, fallback: Value): Value {
  return options.find((option) => option === stored) ?? fallback
}

/** The level, time and equipment chosen last time, or the defaults. Anything unreadable falls back per field. */
export async function loadGuidedFit(db: GetStrongDb): Promise<GuidedFit> {
  const stored = await getSetting<unknown>(db, GUIDED_SETTING, undefined)
  const fields: Partial<Record<keyof GuidedFit, unknown>> = typeof stored === 'object' && stored !== null ? stored : {}
  return {
    level: pick(GUIDED_LEVELS, fields.level, DEFAULT_GUIDED_FIT.level),
    minutes: pick(GUIDED_MINUTES, fields.minutes, DEFAULT_GUIDED_FIT.minutes),
    equipment: pick(GUIDED_EQUIPMENT, fields.equipment, DEFAULT_GUIDED_FIT.equipment),
  }
}

export function saveGuidedFit(db: GetStrongDb, fit: GuidedFit): Promise<void> {
  return setSetting(db, GUIDED_SETTING, fit)
}
