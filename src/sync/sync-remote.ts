/** One synced row as the server stores it. `data` is null for a deleted row. */
export interface RemoteRecord {
  tableName: string
  recordKey: string
  data: unknown
  clientUpdatedAt: number
  isDeleted: boolean
  /** Server time the row last changed, used as the pull cursor. */
  updatedAt: string
}

export type OutgoingRecord = Omit<RemoteRecord, 'updatedAt'>

/** The server side of sync; Supabase in the app, an in-memory fake in tests. */
export interface SyncRemote {
  /** Stores rows; the server keeps whichever copy has the newer `clientUpdatedAt`. */
  push(records: OutgoingRecord[]): Promise<void>
  /** Rows changed after `since`, oldest first, at most `limit`. */
  pull(since: string | undefined, limit: number): Promise<RemoteRecord[]>
}
