import { createDb, newId, type GetStrongDb } from '@/db/db'
import { getCommunityStats, popularTemplateIds, REFRESH_AFTER_MS, refreshCommunityStats, toCommunityStats } from './community-stats'

let db: GetStrongDb

beforeEach(() => {
  db = createDb(`community-${newId()}`)
})

afterEach(() => db.delete())

const rows = [
  { kind: 'template', item_id: 'default-push', rank: 2, people: null },
  { kind: 'exercise', item_id: 'Barbell_Squat', rank: 1, people: 60 },
  { kind: 'template', item_id: 'default-legs', rank: 1, people: null },
  { kind: 'template', item_id: 'default-core', rank: 4, people: null },
  { nonsense: true },
]

describe('toCommunityStats', () => {
  it('should split rows by kind in rank order and drop malformed rows', () => {
    expect(toCommunityStats(rows, 1).templates.map((item) => item.id)).toEqual(['default-legs', 'default-push', 'default-core'])
  })

  it('should keep people counts only when the server sent them', () => {
    expect(toCommunityStats(rows, 1).exercises).toEqual([{ id: 'Barbell_Squat', rank: 1, people: 60 }])
  })
})

describe('popularTemplateIds', () => {
  it('should mark only the top 3 templates as popular', () => {
    expect([...popularTemplateIds(toCommunityStats(rows, 1))].sort()).toEqual(['default-legs', 'default-push'])
  })
})

describe('refreshCommunityStats', () => {
  it('should cache fetched stats', async () => {
    await refreshCommunityStats(db, 1000, async () => rows as never)
    expect((await getCommunityStats(db))?.exercises).toHaveLength(1)
  })

  it('should not refetch while the cache is fresh', async () => {
    await refreshCommunityStats(db, 1000, async () => rows as never)
    const fetcher = vi.fn(async () => [])
    await refreshCommunityStats(db, 1000 + REFRESH_AFTER_MS - 1, fetcher)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('should keep the old stats when a refetch fails', async () => {
    await refreshCommunityStats(db, 1000, async () => rows as never)
    await refreshCommunityStats(db, 1000 + REFRESH_AFTER_MS, async () => {
      throw new Error('offline')
    })
    expect((await getCommunityStats(db))?.fetchedAt).toBe(1000)
  })
})
