/** Local tables whose rows sync to the account. */
export const SYNCED_TABLES = ['sessions', 'sessionExercises', 'sets', 'templates', 'stickyNotes', 'journal', 'exercises', 'settings'] as const
export type SyncedTable = (typeof SYNCED_TABLES)[number]

/** Settings that follow the person across devices. Everything else in `settings` stays on the device. */
export const SYNCED_SETTING_KEYS = [
  'unit',
  'showRpe',
  'restDefaultSec',
  'restByExercise',
  'waterReminders',
  'favoriteExerciseIds',
  'exerciseSort',
  'barWeight',
  'weeklyGoal',
  'proteinTarget',
  'shareCommunityStats',
  'pinnedLiftIds',
]

const KEY_PATHS: Record<SyncedTable, string> = {
  sessions: 'id',
  sessionExercises: 'id',
  sets: 'id',
  templates: 'id',
  stickyNotes: 'exerciseId',
  journal: 'date',
  exercises: 'id',
  settings: 'key',
}

export function isSyncedTable(tableName: string): tableName is SyncedTable {
  return (SYNCED_TABLES as readonly string[]).includes(tableName)
}

export function recordKeyOf(tableName: SyncedTable, row: unknown): string {
  return String((row as Record<string, unknown>)[KEY_PATHS[tableName]])
}

/** Built-in exercises and device-only settings never leave the device. */
export function isSyncedRow(tableName: string, row: unknown): boolean {
  if (!isSyncedTable(tableName) || typeof row !== 'object' || row === null) return false
  if (tableName === 'exercises') return (row as { isCustom?: boolean }).isCustom === true
  if (tableName === 'settings') return SYNCED_SETTING_KEYS.includes((row as { key: string }).key)
  return true
}
