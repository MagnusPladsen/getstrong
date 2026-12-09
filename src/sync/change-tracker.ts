import Dexie, { type DBCore, type DBCoreMutateRequest, type DBCoreTable, type DBCoreTransaction } from 'dexie'
import type { GetStrongDb } from '@/db/db'
import { isSyncedRow, isSyncedTable, recordKeyOf, SYNCED_TABLES, type SyncedTable } from './sync-scope'

/**
 * Records every local write to a synced table in `outbox`, as a Dexie DBCore middleware.
 * Entries are written once the transaction commits, so a rolled-back write is never queued
 * and existing transactions need no extra tables in their scope.
 */

export interface OutboxEntry {
  tableName: string
  recordKey: string
  at: number
  isDelete: boolean
}

const untrackedTransactions = new WeakSet<object>()

/** Runs `work` in one transaction whose writes are not queued, for applying rows that came from the server. */
export function runWithoutTracking<T>(db: GetStrongDb, work: () => Promise<T>): Promise<T> {
  const tables = [...SYNCED_TABLES.map((name) => db.table(name)), db.outbox]
  return db.transaction('rw', tables, () => {
    const transaction = Dexie.currentTransaction as unknown as { idbtrans: object }
    untrackedTransactions.add(transaction.idbtrans)
    return work()
  })
}

const pending = new WeakMap<DBCoreTransaction, Map<string, OutboxEntry>>()

async function rowsBeingDeleted(table: DBCoreTable, request: DBCoreMutateRequest): Promise<unknown[]> {
  if (request.type === 'delete') return (await table.getMany({ trans: request.trans, keys: request.keys })).filter(Boolean)
  if (request.type === 'deleteRange') {
    const result = await table.query({ trans: request.trans, values: true, query: { index: table.schema.primaryKey, range: request.range } })
    return result.result
  }
  return []
}

function entriesFor(tableName: SyncedTable, rows: readonly unknown[], isDelete: boolean): OutboxEntry[] {
  const at = Date.now()
  return rows.filter((row) => isSyncedRow(tableName, row)).map((row) => ({ tableName, recordKey: recordKeyOf(tableName, row), at, isDelete }))
}

function queueAfterCommit(db: GetStrongDb, transaction: DBCoreTransaction, entries: OutboxEntry[]): void {
  if (entries.length === 0) return
  let queued = pending.get(transaction)
  if (!queued) {
    const forTransaction = new Map<string, OutboxEntry>()
    queued = forTransaction
    pending.set(transaction, forTransaction)
    ;(transaction as unknown as IDBTransaction).addEventListener('complete', () => {
      void Dexie.ignoreTransaction(() => db.outbox.bulkPut([...forTransaction.values()]))
    })
  }
  for (const entry of entries) queued.set(`${entry.tableName}/${entry.recordKey}`, entry)
}

function trackTable(db: GetStrongDb, tableName: SyncedTable, table: DBCoreTable): DBCoreTable {
  return {
    ...table,
    async mutate(request) {
      if (untrackedTransactions.has(request.trans)) return table.mutate(request)
      const isDelete = request.type === 'delete' || request.type === 'deleteRange'
      const deleted = isDelete ? await rowsBeingDeleted(table, request) : []
      const result = await table.mutate(request)
      const rows = isDelete ? deleted : request.type === 'add' || request.type === 'put' ? request.values : []
      queueAfterCommit(db, request.trans, entriesFor(tableName, rows, isDelete))
      return result
    },
  }
}

export function installChangeTracking(db: GetStrongDb): void {
  db.use({
    stack: 'dbcore',
    name: 'changeTracking',
    create(down: DBCore): DBCore {
      return {
        ...down,
        table(tableName) {
          const table = down.table(tableName)
          return isSyncedTable(tableName) ? trackTable(db, tableName, table) : table
        },
      }
    },
  })
}
