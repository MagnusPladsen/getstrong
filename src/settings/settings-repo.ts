import type { GetStrongDb } from '@/db/db'

export async function getSetting<T>(db: GetStrongDb, key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key)
  return row ? (row.value as T) : fallback
}

export async function setSetting(db: GetStrongDb, key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value })
}
