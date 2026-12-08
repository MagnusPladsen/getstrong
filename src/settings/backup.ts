import { syncBuiltInExercises } from '@/db/exercise-sync'
import type { GetStrongDb } from '@/db/db'

export interface BackupFile {
  app: 'getstrong'
  schemaVersion: number
  exportedAt: string
  tables: Record<string, unknown[]>
}

const NOT_A_BACKUP = 'This is not a GetStrong backup'
const NEWER_VERSION = 'This backup is from a newer version of GetStrong'
const DAMAGED_BACKUP = 'This backup is damaged and was not imported.'
const SCHEMA_VERSION = 2
const TABLE_ADDED_IN_VERSION: Record<string, number> = { journal: 2 }
const OBJECT_URL_LIFETIME_MS = 40_000
const TRANSIENT_SETTING_KEYS = ['activeRest']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function exportData(db: GetStrongDb): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {}
  await db.transaction('r', db.tables, async () => {
    for (const table of db.tables) tables[table.name] = await table.toArray()
  })
  tables.settings = (tables.settings as { key: string }[]).filter((row) => !TRANSIENT_SETTING_KEYS.includes(row.key))
  return { app: 'getstrong', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), tables }
}

function localDateStamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function backupFileName(): string {
  return `getstrong-backup-${localDateStamp(new Date())}.json`
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_LIFETIME_MS)
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

async function shareFile(file: File): Promise<boolean> {
  if (!navigator.canShare?.({ files: [file] })) return false
  try {
    await navigator.share({ files: [file] })
    return true
  } catch (error) {
    return isAbortError(error)
  }
}

export async function saveBackup(backup: BackupFile): Promise<void> {
  const fileName = backupFileName()
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' })
  const wasShared = await shareFile(new File([blob], fileName, { type: 'application/json' }))
  if (!wasShared) downloadBlob(blob, fileName)
}

function parseBackup(db: GetStrongDb, json: string): Record<string, unknown[]> {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error(NOT_A_BACKUP)
  }
  if (!isRecord(parsed) || parsed.app !== 'getstrong' || !isRecord(parsed.tables)) throw new Error(NOT_A_BACKUP)
  const backupVersion = parsed.schemaVersion
  if (typeof backupVersion !== 'number') throw new Error(NOT_A_BACKUP)
  if (backupVersion > SCHEMA_VERSION) throw new Error(NEWER_VERSION)
  const tables: Record<string, unknown[]> = {}
  for (const { name } of db.tables) {
    const rows = parsed.tables[name]
    const isNewerThanBackup = (TABLE_ADDED_IN_VERSION[name] ?? 1) > backupVersion
    if (Array.isArray(rows)) tables[name] = rows
    else if (!(isNewerThanBackup && rows === undefined)) throw new Error(NOT_A_BACKUP)
  }
  return tables
}

function replaceAllTables(db: GetStrongDb, tables: Record<string, unknown[]>): Promise<void> {
  return db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      if (!(table.name in tables)) continue
      await table.clear()
      await table.bulkAdd(tables[table.name])
    }
  })
}

export async function importData(db: GetStrongDb, json: string): Promise<{ sessions: number; exercises: number }> {
  const tables = parseBackup(db, json)
  try {
    await replaceAllTables(db, tables)
  } catch {
    throw new Error(DAMAGED_BACKUP)
  }
  await syncBuiltInExercises(db)
  return { sessions: tables.sessions.length, exercises: tables.exercises.length }
}
