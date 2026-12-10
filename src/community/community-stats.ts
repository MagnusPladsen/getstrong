import type { GetStrongDb } from '@/db/db'
import { getSetting, setSetting } from '@/settings/settings-repo'
import { getSupabase } from '@/sync/supabase-client'

/** Synced: whether this person's training counts toward community stats. */
export const SHARE_COMMUNITY_STATS_SETTING = 'shareCommunityStats'
/** Device-only cache of the last fetched stats. */
export const COMMUNITY_STATS_CACHE = 'communityStats'
export const REFRESH_AFTER_MS = 12 * 60 * 60 * 1000
export const POPULAR_TEMPLATE_RANK = 3

export interface RankedItem {
  id: string
  rank: number
  /** Only set once enough people use the app for counts to stay anonymous. */
  people?: number
}

export interface CommunityStats {
  fetchedAt: number
  exercises: RankedItem[]
  templates: RankedItem[]
}

interface StatsRow {
  kind: string
  item_id: string
  rank: number
  people: number | null
}

export type StatsFetcher = () => Promise<StatsRow[] | undefined>

function isStatsRow(row: unknown): row is StatsRow {
  const value = row as Partial<StatsRow> | null
  return typeof value?.kind === 'string' && typeof value.item_id === 'string' && typeof value.rank === 'number'
}

export function toCommunityStats(rows: unknown[], fetchedAt: number): CommunityStats {
  const valid = rows.filter(isStatsRow).sort((first, second) => first.rank - second.rank)
  const pick = (kind: string): RankedItem[] =>
    valid
      .filter((row) => row.kind === kind)
      .map((row) => (row.people === null ? { id: row.item_id, rank: row.rank } : { id: row.item_id, rank: row.rank, people: row.people }))
  return { fetchedAt, exercises: pick('exercise'), templates: pick('template') }
}

const fetchFromSupabase: StatsFetcher = async () => {
  const client = await getSupabase()
  if (!client) return undefined
  const { data, error } = await client.from('community_stats').select('kind, item_id, rank, people')
  return error ? undefined : (data as StatsRow[])
}

export async function getCommunityStats(db: GetStrongDb): Promise<CommunityStats | null> {
  return getSetting<CommunityStats | null>(db, COMMUNITY_STATS_CACHE, null)
}

/** Refetches when the cache is older than 12 hours; keeps the old stats when offline. */
export async function refreshCommunityStats(db: GetStrongDb, now: number = Date.now(), fetcher: StatsFetcher = fetchFromSupabase): Promise<void> {
  const cached = await getCommunityStats(db)
  if (cached && now - cached.fetchedAt < REFRESH_AFTER_MS) return
  const rows = await fetcher().catch(() => undefined)
  if (rows) await setSetting(db, COMMUNITY_STATS_CACHE, toCommunityStats(rows, now))
}

export function popularTemplateIds(stats: CommunityStats | null): Set<string> {
  return new Set((stats?.templates ?? []).filter((item) => item.rank <= POPULAR_TEMPLATE_RANK).map((item) => item.id))
}

export function exerciseRanks(stats: CommunityStats | null): Map<string, number> {
  return new Map((stats?.exercises ?? []).map((item) => [item.id, item.rank]))
}
