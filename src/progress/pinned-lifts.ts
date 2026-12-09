import type { GetStrongDb } from '@/db/db'
import { getSetting, setSetting } from '@/settings/settings-repo'

/** Synced: exercise ids whose estimated 1RM chart is pinned to the Progress overview, in pin order. */
export const PINNED_LIFTS_SETTING = 'pinnedLiftIds'
export const MAX_PINNED_LIFTS = 6

export async function getPinnedLiftIds(db: GetStrongDb): Promise<string[]> {
  const ids = await getSetting<unknown>(db, PINNED_LIFTS_SETTING, [])
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : []
}

/** Pins or unpins a lift. Returns false when the pin limit stops a new pin. */
export async function togglePinnedLift(db: GetStrongDb, exerciseId: string): Promise<boolean> {
  return db.transaction('rw', db.settings, async () => {
    const ids = await getPinnedLiftIds(db)
    if (ids.includes(exerciseId)) {
      await setSetting(db, PINNED_LIFTS_SETTING, ids.filter((id) => id !== exerciseId))
      return true
    }
    if (ids.length >= MAX_PINNED_LIFTS) return false
    await setSetting(db, PINNED_LIFTS_SETTING, [...ids, exerciseId])
    return true
  })
}
