import type { GetStrongDb } from '@/db/db'
import { getSetting, setSetting } from '@/settings/settings-repo'
import type { GuidedEquipment, GuidedLevel } from './exercise-traits'
import type { GuidedMinutes } from './generator'

/** Stays on the device: a level is personal, but equipment depends on where this phone is used. */
export const GUIDED_SETTING = 'guidedStart'

export const GUIDED_LEVELS: readonly GuidedLevel[] = ['beginner', 'intermediate', 'advanced']
export const GUIDED_MINUTES: readonly GuidedMinutes[] = [30, 45, 60]
/** The things a person can tick at home, in the order they are shown. Bodyweight needs no tick: it is always part of a plan. */
export const HOME_EQUIPMENT: readonly GuidedEquipment[] = ['dumbbells', 'bench', 'bands', 'pullup-bar']
const ALL_EQUIPMENT: readonly GuidedEquipment[] = ['gym', ...HOME_EQUIPMENT]

export interface GuidedFit {
  level: GuidedLevel
  minutes: GuidedMinutes
  /** What the person has. `gym` stands for everything; an empty list is bodyweight only. */
  equipment: GuidedEquipment[]
}

/** What a first-time person sees chosen: the careful level, a normal session, a normal gym. */
export const DEFAULT_GUIDED_FIT: GuidedFit = { level: 'beginner', minutes: 45, equipment: ['gym'] }

/** The single choice older versions stored, as the things it stood for. */
const LEGACY_EQUIPMENT: Readonly<Record<string, GuidedEquipment[]>> = {
  gym: ['gym'],
  dumbbells: ['dumbbells', 'bench'],
  bodyweight: [],
}

function pick<Value>(options: readonly Value[], stored: unknown, fallback: Value): Value {
  return options.find((option) => option === stored) ?? fallback
}

function readEquipment(stored: unknown): GuidedEquipment[] {
  if (typeof stored === 'string') return LEGACY_EQUIPMENT[stored] ?? DEFAULT_GUIDED_FIT.equipment
  if (!Array.isArray(stored)) return DEFAULT_GUIDED_FIT.equipment
  const chosen = ALL_EQUIPMENT.filter((option) => stored.includes(option))
  return chosen.includes('gym') ? ['gym'] : chosen
}

/** Ticks or unticks one thing. "Gym" stands alone: choosing it clears the rest, and ticking a single thing leaves the gym. */
export function toggleEquipment(current: readonly GuidedEquipment[], option: GuidedEquipment): GuidedEquipment[] {
  if (option === 'gym') return current.includes('gym') ? [] : ['gym']
  const home: GuidedEquipment[] = current.filter((entry) => entry !== 'gym')
  const next = home.includes(option) ? home.filter((entry) => entry !== option) : [...home, option]
  return ALL_EQUIPMENT.filter((entry) => next.includes(entry))
}

/** The level, time and equipment chosen last time, or the defaults. Anything unreadable falls back per field. */
export async function loadGuidedFit(db: GetStrongDb): Promise<GuidedFit> {
  const stored = await getSetting<unknown>(db, GUIDED_SETTING, undefined)
  const fields: Partial<Record<keyof GuidedFit, unknown>> = typeof stored === 'object' && stored !== null ? stored : {}
  return {
    level: pick(GUIDED_LEVELS, fields.level, DEFAULT_GUIDED_FIT.level),
    minutes: pick(GUIDED_MINUTES, fields.minutes, DEFAULT_GUIDED_FIT.minutes),
    equipment: readEquipment(fields.equipment),
  }
}

export function saveGuidedFit(db: GetStrongDb, fit: GuidedFit): Promise<void> {
  return setSetting(db, GUIDED_SETTING, fit)
}
