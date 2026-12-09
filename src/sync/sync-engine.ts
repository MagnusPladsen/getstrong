import type { GetStrongDb } from '@/db/db'
import { runWithoutTracking, type OutboxEntry } from './change-tracker'
import { isSyncedRow, isSyncedTable, recordKeyOf, SYNCED_TABLES } from './sync-scope'
import type { OutgoingRecord, RemoteRecord, SyncRemote } from './sync-remote'

export const SYNC_BATCH_SIZE = 500
export const PULL_CURSOR_KEY = 'pullCursor'
export const UPLOADED_USER_KEY = 'uploadedUserId'

export interface SyncResult {
  pushed: number
  pulled: number
}

async function toOutgoing(db: GetStrongDb, entry: OutboxEntry): Promise<OutgoingRecord> {
  const row = entry.isDelete ? undefined : await db.table(entry.tableName).get(entry.recordKey)
  return { tableName: entry.tableName, recordKey: entry.recordKey, data: row ?? null, clientUpdatedAt: entry.at, isDeleted: row === undefined }
}

/** Removes sent entries, unless the row changed again while the push was in flight. */
async function clearSent(db: GetStrongDb, sent: OutboxEntry[]): Promise<void> {
  await db.transaction('rw', db.outbox, async () => {
    const current = await db.outbox.bulkGet(sent.map((entry) => [entry.tableName, entry.recordKey] as [string, string]))
    const unchanged = sent.filter((entry, index) => current[index]?.at === entry.at)
    await db.outbox.bulkDelete(unchanged.map((entry) => [entry.tableName, entry.recordKey] as [string, string]))
  })
}

async function pushOutbox(db: GetStrongDb, remote: SyncRemote): Promise<number> {
  const entries = await db.outbox.orderBy('at').toArray()
  for (let start = 0; start < entries.length; start += SYNC_BATCH_SIZE) {
    const batch = entries.slice(start, start + SYNC_BATCH_SIZE)
    await remote.push(await Promise.all(batch.map((entry) => toOutgoing(db, entry))))
    await clearSent(db, batch)
  }
  return entries.length
}

async function applyPulled(db: GetStrongDb, records: RemoteRecord[]): Promise<void> {
  await runWithoutTracking(db, async () => {
    for (const record of records) {
      if (!isSyncedTable(record.tableName)) continue
      const pending = await db.outbox.get([record.tableName, record.recordKey])
      if (pending && pending.at > record.clientUpdatedAt) continue
      const table = db.table(record.tableName)
      if (record.isDeleted) await table.delete(record.recordKey)
      else if (isSyncedRow(record.tableName, record.data)) await table.put(record.data)
    }
  })
}

/** Rows can commit a little after rows stamped later, so each sync re-reads a short window before the cursor. */
const PULL_OVERLAP_MS = 60_000

function withOverlap(cursor: string | undefined): string | undefined {
  return cursor === undefined ? undefined : new Date(new Date(cursor).getTime() - PULL_OVERLAP_MS).toISOString()
}

async function pullChanges(db: GetStrongDb, remote: SyncRemote): Promise<number> {
  let cursor = (await db.syncState.get(PULL_CURSOR_KEY))?.value as string | undefined
  let since = withOverlap(cursor)
  let pulled = 0
  for (;;) {
    const page = await remote.pull(since, SYNC_BATCH_SIZE)
    if (page.length === 0) break
    await applyPulled(db, page)
    pulled += page.length
    const pageEnd = page[page.length - 1].updatedAt
    if (cursor === undefined || pageEnd > cursor) cursor = pageEnd
    since = pageEnd
    await db.syncState.put({ key: PULL_CURSOR_KEY, value: cursor })
    if (page.length < SYNC_BATCH_SIZE) break
  }
  return pulled
}

/** Pushes local changes, then pulls everything changed on the server since the last pull. */
export async function syncNow(db: GetStrongDb, remote: SyncRemote): Promise<SyncResult> {
  const pushed = await pushOutbox(db, remote)
  const pulled = await pullChanges(db, remote)
  return { pushed, pulled }
}

/** Queues every syncable row on this device, for the first sign-in. Returns how many were queued. */
export async function queueEverythingForUpload(db: GetStrongDb): Promise<number> {
  const now = Date.now()
  const entries: OutboxEntry[] = []
  for (const tableName of SYNCED_TABLES) {
    const rows = await db.table(tableName).toArray()
    for (const row of rows.filter((candidate) => isSyncedRow(tableName, candidate))) {
      const updatedAt = (row as { updatedAt?: number }).updatedAt
      entries.push({ tableName, recordKey: recordKeyOf(tableName, row), at: updatedAt ?? now, isDelete: false })
    }
  }
  await db.outbox.bulkPut(entries)
  return entries.length
}

/** Makes the next sign-in on this device upload everything and pull from the start. */
export async function forgetSyncedAccount(db: GetStrongDb): Promise<void> {
  await db.syncState.bulkDelete([UPLOADED_USER_KEY, PULL_CURSOR_KEY])
}
