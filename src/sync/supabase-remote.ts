import type { SupabaseClient } from '@supabase/supabase-js'
import type { RemoteRecord, SyncRemote } from './sync-remote'

interface RecordRow {
  table_name: string
  record_key: string
  data: unknown
  client_updated_at: number
  deleted: boolean
  updated_at: string
}

const RECORD_COLUMNS = 'table_name, record_key, data, client_updated_at, deleted, updated_at'

function toRemoteRecord(row: RecordRow): RemoteRecord {
  return {
    tableName: row.table_name,
    recordKey: row.record_key,
    data: row.data,
    clientUpdatedAt: Number(row.client_updated_at),
    isDeleted: row.deleted,
    updatedAt: row.updated_at,
  }
}

/** The `records` table and `push_records` RPC; row-level security limits both to the signed-in user. */
export function createSupabaseRemote(client: SupabaseClient): SyncRemote {
  return {
    async push(records) {
      const rows = records.map((record) => ({
        table_name: record.tableName,
        record_key: record.recordKey,
        data: record.data,
        client_updated_at: record.clientUpdatedAt,
        deleted: record.isDeleted,
      }))
      const { error } = await client.rpc('push_records', { rows })
      if (error) throw new Error(error.message)
    },
    async pull(since, limit) {
      const base = client.from('records').select(RECORD_COLUMNS)
      const filtered = since === undefined ? base : base.gt('updated_at', since)
      const { data, error } = await filtered.order('updated_at', { ascending: true }).limit(limit)
      if (error) throw new Error(error.message)
      return (data as RecordRow[]).map(toRemoteRecord)
    },
  }
}
