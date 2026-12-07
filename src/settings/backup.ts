import type { GetStrongDb } from '@/db/db'

export interface BackupFile {
  app: 'getstrong'
  schemaVersion: 1
  exportedAt: string
  tables: Record<string, unknown[]>
}

const NOT_A_BACKUP = 'This is not a GetStrong backup'
const NEWER_VERSION = 'This backup is from a newer version of GetStrong'
const SCHEMA_VERSION = 1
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

export function downloadBackup(file: BackupFile): void {
  const blob = new Blob([JSON.stringify(file)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `getstrong-backup-${localDateStamp(new Date())}.json`
  link.click()
  URL.revokeObjectURL(url)
}

function parseBackup(db: GetStrongDb, json: string): Record<string, unknown[]> {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error(NOT_A_BACKUP)
  }
  if (!isRecord(parsed) || parsed.app !== 'getstrong' || !isRecord(parsed.tables)) throw new Error(NOT_A_BACKUP)
  const tables = parsed.tables
  if (db.tables.some((table) => !Array.isArray(tables[table.name]))) throw new Error(NOT_A_BACKUP)
  if (typeof parsed.schemaVersion !== 'number') throw new Error(NOT_A_BACKUP)
  if (parsed.schemaVersion > SCHEMA_VERSION) throw new Error(NEWER_VERSION)
  return tables as Record<string, unknown[]>
}

export async function importData(db: GetStrongDb, json: string): Promise<{ sessions: number; exercises: number }> {
  const tables = parseBackup(db, json)
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear()
      await table.bulkAdd(tables[table.name])
    }
  })
  return { sessions: tables.sessions.length, exercises: tables.exercises.length }
}
