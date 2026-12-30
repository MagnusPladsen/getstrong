import Dexie, { type ObservabilitySet } from 'dexie'
import type { GetStrongDb } from '@/db/db'
import { getLocale } from '@/i18n/locale-store'
import type { Locale } from '@/i18n/locales'
import { computeXpProfile, dayNumber, type WorkoutInput, type XpInput, type XpProfile } from './xp-engine'

/** What every XP screen shows: the finished workouts and the profile worked out from them. */
export interface XpData {
  workouts: WorkoutInput[]
  profile: XpProfile
}

export interface XpSource {
  /** Reads everything the profile is worked out from. */
  loadInput: (db: GetStrongDb) => Promise<XpInput>
  /** Names of the tables `loadInput` reads, apart from settings. */
  tables: readonly string[]
  /** The one setting `loadInput` reads. Other settings change often and leave the profile as it is. */
  loadWeeklyGoal: (db: GetStrongDb) => Promise<number>
}

export interface XpStore {
  /** The last loaded data, or undefined until the first load has finished. */
  getData: () => XpData | undefined
  /** Calls `listener` when the data changes. Loading starts with the first listener. */
  subscribe: (listener: () => void) => () => void
  /** Forgets the loaded data, as on a fresh launch. */
  reset: () => void
  /** Stops watching the database. */
  dispose: () => void
}

const SETTINGS_TABLE = 'settings'

/** Streaks and "this week" depend on the date, and the text in the profile on the language. */
interface Computed {
  data: XpData
  day: number
  locale: Locale
}

/**
 * One shared copy of the XP data for a database. Reading it takes every workout and set, so all screens
 * share one read: the store reads once, reads again only after a write to the tables it came from, and
 * hands the last result to a screen that opens later. While nothing listens it only notes that a write
 * happened, so ticking sets in a running workout costs nothing here.
 */
export function createXpStore(db: GetStrongDb, source: XpSource): XpStore {
  const listeners = new Set<() => void>()
  const tablePrefix = `idb://${db.name}/`
  let input: XpInput | undefined
  let computed: Computed | undefined
  let isDataStale = true
  let isGoalStale = false
  let isLoading = false
  let isWatching = false
  /** Goes up on reset, so a load that was under way then is thrown away. */
  let generation = 0

  function compute(from: XpInput): Computed {
    const now = Date.now()
    const profile = computeXpProfile({ ...from, now })
    return { data: { workouts: from.workouts, profile }, day: dayNumber(now), locale: getLocale() }
  }

  function notify(): void {
    listeners.forEach((listener) => listener())
  }

  function getData(): XpData | undefined {
    const isOutdated = computed !== undefined && (computed.day !== dayNumber(Date.now()) || computed.locale !== getLocale())
    if (isOutdated && input) {
      computed = compute(input)
      // The screen asking gets the new data now; the others hear about it once this render is over.
      queueMicrotask(notify)
    }
    return computed?.data
  }

  function publish(next: XpInput): void {
    input = next
    computed = compute(next)
    notify()
  }

  async function loadStaleParts(): Promise<void> {
    if (isDataStale || !input) {
      isDataStale = false
      isGoalStale = false
      const startedGeneration = generation
      const next = await source.loadInput(db)
      if (generation === startedGeneration) publish(next)
      return
    }
    isGoalStale = false
    const startedGeneration = generation
    const weeklyGoal = await source.loadWeeklyGoal(db)
    if (generation === startedGeneration && input && weeklyGoal !== input.weeklyGoal) publish({ ...input, weeklyGoal })
  }

  async function refresh(): Promise<void> {
    if (isLoading) return
    isLoading = true
    const startedGeneration = generation
    try {
      while ((isDataStale || isGoalStale) && generation === startedGeneration) await loadStaleParts()
    } catch (error) {
      if (generation === startedGeneration) {
        isDataStale = true
        console.error('Loading XP failed', error)
      }
    } finally {
      if (generation === startedGeneration) isLoading = false
    }
  }

  /** Dexie reports each finished write as `idb://<database>/<table>/<index>` parts. */
  function handleMutation(parts: ObservabilitySet): void {
    let isChanged = false
    for (const part of Object.keys(parts)) {
      if (!part.startsWith(tablePrefix)) continue
      const tableName = part.slice(tablePrefix.length).split('/', 1)[0]
      if (tableName === SETTINGS_TABLE) isGoalStale = true
      else if (source.tables.includes(tableName)) isDataStale = true
      else continue
      isChanged = true
    }
    if (isChanged && listeners.size > 0) void refresh()
  }

  function subscribe(listener: () => void): () => void {
    if (!isWatching) {
      isWatching = true
      Dexie.on('storagemutated', handleMutation)
    }
    listeners.add(listener)
    void refresh()
    return () => listeners.delete(listener)
  }

  function reset(): void {
    generation += 1
    input = undefined
    computed = undefined
    isDataStale = true
    isGoalStale = false
    isLoading = false
  }

  function dispose(): void {
    reset()
    listeners.clear()
    if (isWatching) Dexie.on.storagemutated.unsubscribe(handleMutation)
    isWatching = false
  }

  return { getData, subscribe, reset, dispose }
}
