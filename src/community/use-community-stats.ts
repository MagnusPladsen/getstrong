import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { db } from '@/db/db'
import { getCommunityStats, refreshCommunityStats, type CommunityStats } from './community-stats'

/** The cached community stats; refreshes them in the background when stale. Null when there are none. */
export function useCommunityStats(): CommunityStats | null | undefined {
  useEffect(() => {
    void refreshCommunityStats(db)
  }, [])
  return useLiveQuery(() => getCommunityStats(db), [])
}
