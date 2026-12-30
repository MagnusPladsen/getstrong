import { DEFAULT_STATS_RANGE, STATS_RANGES, type StatsRange } from './stats'

/** Device-local: the range last picked on the Progress page. */
export const RANGE_STORAGE_KEY = 'gs-progress-range'

/** The range picked last time on this device, or the default. */
export function readStoredRange(): StatsRange {
  try {
    const stored = localStorage.getItem(RANGE_STORAGE_KEY)
    return STATS_RANGES.find((range) => range === stored) ?? DEFAULT_STATS_RANGE
  } catch {
    return DEFAULT_STATS_RANGE
  }
}

export function storeRange(range: StatsRange): void {
  try {
    localStorage.setItem(RANGE_STORAGE_KEY, range)
  } catch {
    // Private mode or a full disk: the choice lasts until the page closes.
  }
}
