import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { getSetting } from '@/settings/settings-repo'
import { onLaunchCacheReset } from './launch-cache'
import type { WeightUnit } from './units'

const UNIT_SETTING = 'unit'
const DEFAULT_UNIT: WeightUnit = 'kg'
/** A copy of the setting that can be read without waiting, so pounds never show as kilograms for a moment. */
const UNIT_STORAGE_KEY = 'gs-weight-unit'

function readRememberedUnit(): WeightUnit | undefined {
  try {
    const stored = localStorage.getItem(UNIT_STORAGE_KEY)
    return stored === 'kg' || stored === 'lb' ? stored : undefined
  } catch {
    return undefined
  }
}

let lastLoadedUnit = readRememberedUnit()

function rememberUnit(unit: WeightUnit): void {
  if (unit === lastLoadedUnit) return
  lastLoadedUnit = unit
  try {
    localStorage.setItem(UNIT_STORAGE_KEY, unit)
  } catch {
    // Without storage the unit is known again once the database has answered.
  }
}

onLaunchCacheReset(() => {
  lastLoadedUnit = undefined
  try {
    localStorage.removeItem(UNIT_STORAGE_KEY)
  } catch {
    // Nothing was stored.
  }
})

async function loadAndRememberUnit(): Promise<WeightUnit> {
  const unit = await getSetting<WeightUnit>(db, UNIT_SETTING, DEFAULT_UNIT)
  rememberUnit(unit)
  return unit
}

/**
 * The weight unit from Settings, live. It never holds a screen back: until the database has answered
 * it is the unit from the last time the app ran, or kilograms on a first run.
 */
export function useWeightUnit(): WeightUnit {
  return useLiveQuery(loadAndRememberUnit, []) ?? lastLoadedUnit ?? DEFAULT_UNIT
}
