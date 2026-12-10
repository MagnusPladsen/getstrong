import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useSyncExternalStore } from 'react'
import { db } from '@/db/db'
import { getSupabase } from './supabase-client'
import { createSupabaseRemote } from './supabase-remote'
import { PULL_CURSOR_KEY, queueEverythingForUpload, syncNow, UPLOADED_USER_KEY } from './sync-engine'
import { useAuth } from './use-auth'
import { publishSnapshotIfPublic } from '@/social/social-api'

const SYNC_INTERVAL_MS = 5 * 60_000
const LAST_SYNCED_KEY = 'lastSyncedAt'
const LAST_ERROR_KEY = 'lastError'

let isSyncing = false
let isRerunWanted = false
let activeRunner: (() => void) | undefined
const syncingListeners = new Set<() => void>()

function setSyncing(value: boolean): void {
  isSyncing = value
  for (const listener of syncingListeners) listener()
}

/** On the first sign-in on this device (or a different account), uploads everything and pulls from the start. */
async function prepareForUser(userId: string): Promise<void> {
  const uploaded = await db.syncState.get(UPLOADED_USER_KEY)
  if (uploaded?.value === userId) return
  await db.syncState.delete(PULL_CURSOR_KEY)
  await queueEverythingForUpload(db)
  await db.syncState.put({ key: UPLOADED_USER_KEY, value: userId })
}

async function runSync(userId: string): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) return
  if (isSyncing) {
    isRerunWanted = true
    return
  }
  setSyncing(true)
  try {
    await prepareForUser(userId)
    await syncNow(db, createSupabaseRemote(supabase))
    await publishSnapshotIfPublic(db)
    await db.syncState.bulkPut([{ key: LAST_SYNCED_KEY, value: Date.now() }])
    await db.syncState.delete(LAST_ERROR_KEY)
  } catch (error) {
    await db.syncState.put({ key: LAST_ERROR_KEY, value: error instanceof Error ? error.message : String(error) })
  } finally {
    setSyncing(false)
    if (isRerunWanted) {
      isRerunWanted = false
      void runSync(userId)
    }
  }
}

/** Asks for a sync soon, e.g. after a workout is finished. Does nothing when signed out. */
export function requestSync(): void {
  activeRunner?.()
}

/** Keeps the signed-in account in sync: on start, when back online, on focus and every five minutes. Mount once. */
export function useSync(): void {
  const auth = useAuth()
  const userId = auth.status === 'signedIn' ? auth.userId : undefined

  useEffect(() => {
    if (!userId) return
    const run = () => {
      if (navigator.onLine) void runSync(userId)
    }
    const runWhenVisible = () => {
      if (document.visibilityState === 'visible') run()
    }
    activeRunner = run
    run()
    window.addEventListener('online', run)
    window.addEventListener('focus', run)
    const interval = window.setInterval(runWhenVisible, SYNC_INTERVAL_MS)
    return () => {
      activeRunner = undefined
      window.removeEventListener('online', run)
      window.removeEventListener('focus', run)
      window.clearInterval(interval)
    }
  }, [userId])
}

export interface SyncStatus {
  lastSyncedAt?: number
  isSyncing: boolean
  error?: string
}

function subscribeSyncing(listener: () => void): () => void {
  syncingListeners.add(listener)
  return () => syncingListeners.delete(listener)
}

export function useSyncStatus(): SyncStatus {
  const syncing = useSyncExternalStore(subscribeSyncing, () => isSyncing)
  const rows = useLiveQuery(() => db.syncState.bulkGet([LAST_SYNCED_KEY, LAST_ERROR_KEY]), [])
  return {
    isSyncing: syncing,
    lastSyncedAt: rows?.[0]?.value as number | undefined,
    error: rows?.[1]?.value as string | undefined,
  }
}
