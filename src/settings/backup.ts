import { syncBuiltInExercises } from '@/db/exercise-sync'
import type { GetStrongDb } from '@/db/db'
import { toDateKey } from '@/lib/dates'
import { saveFile } from '@/lib/save-file'
import { t } from '@/i18n/translate'

export interface BackupFile {
  app: 'getstrong'
  schemaVersion: number
  exportedAt: string
  tables: Record<string, unknown[]>
}

const DAMAGED_ERROR_NAMES = new Set(['DataError', 'ConstraintError', 'BulkError'])
const SCHEMA_VERSION = 2
const TABLE_ADDED_IN_VERSION: Record<string, number> = { journal: 2 }
const TRANSIENT_SETTING_KEYS = ['activeRest']
const DEVICE_ONLY_TABLES = ['outbox', 'syncState']

function backupTables(db: GetStrongDb) {
  return db.tables.filter((table) => !DEVICE_ONLY_TABLES.includes(table.name))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function exportData(db: GetStrongDb): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {}
  await db.transaction('r', backupTables(db), async () => {
    for (const table of backupTables(db)) tables[table.name] = await table.toArray()
  })
  tables.settings = (tables.settings as { key: string }[]).filter((row) => !TRANSIENT_SETTING_KEYS.includes(row.key))
  return { app: 'getstrong', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), tables }
}

function backupFileName(): string {
  return `getstrong-backup-${toDateKey(new Date())}.json`
}

export async function saveBackup(backup: BackupFile): Promise<void> {
  await saveFile(new Blob([JSON.stringify(backup)], { type: 'application/json' }), backupFileName())
}

function parseBackup(db: GetStrongDb, json: string): Record<string, unknown[]> {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error(t('settings.backup.notABackup'))
  }
  if (!isRecord(parsed) || parsed.app !== 'getstrong' || !isRecord(parsed.tables)) throw new Error(t('settings.backup.notABackup'))
  const backupVersion = parsed.schemaVersion
  if (typeof backupVersion !== 'number') throw new Error(t('settings.backup.notABackup'))
  if (backupVersion > SCHEMA_VERSION) throw new Error(t('settings.backup.newerVersion'))
  const tables: Record<string, unknown[]> = {}
  for (const { name } of backupTables(db)) {
    const rows = parsed.tables[name]
    const isNewerThanBackup = (TABLE_ADDED_IN_VERSION[name] ?? 1) > backupVersion
    if (Array.isArray(rows)) tables[name] = rows
    else if (!(isNewerThanBackup && rows === undefined)) throw new Error(t('settings.backup.notABackup'))
  }
  return tables
}

function replaceAllTables(db: GetStrongDb, tables: Record<string, unknown[]>): Promise<void> {
  return db.transaction('rw', backupTables(db), async () => {
    for (const table of backupTables(db)) {
      if (!(table.name in tables)) continue
      await table.clear()
      await table.bulkAdd(tables[table.name])
    }
  })
}

function describeImportFailure(error: unknown): string {
  const name = error instanceof Error || error instanceof DOMException ? error.name : ''
  if (DAMAGED_ERROR_NAMES.has(name)) return t('settings.backup.damaged')
  return t(name === 'QuotaExceededError' ? 'settings.backup.storageFull' : 'settings.backup.failed')
}

export async function importData(db: GetStrongDb, json: string): Promise<{ sessions: number; exercises: number }> {
  const tables = parseBackup(db, json)
  try {
    await replaceAllTables(db, tables)
  } catch (error) {
    throw new Error(describeImportFailure(error))
  }
  await syncBuiltInExercises(db)
  return { sessions: tables.sessions.length, exercises: tables.exercises.length }
}
