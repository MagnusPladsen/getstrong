import { createDb, newId, type GetStrongDb } from '@/db/db'
import { getPinnedLiftIds, MAX_PINNED_LIFTS, togglePinnedLift } from './pinned-lifts'

let db: GetStrongDb

beforeEach(() => {
  db = createDb(`pins-${newId()}`)
})

afterEach(() => db.delete())

describe('togglePinnedLift', () => {
  it('should pin lifts in the order they were pinned', async () => {
    await togglePinnedLift(db, 'squat')
    await togglePinnedLift(db, 'bench')
    expect(await getPinnedLiftIds(db)).toEqual(['squat', 'bench'])
  })

  it('should unpin a pinned lift', async () => {
    await togglePinnedLift(db, 'squat')
    await togglePinnedLift(db, 'squat')
    expect(await getPinnedLiftIds(db)).toEqual([])
  })

  it('should refuse a new pin at the limit', async () => {
    for (let index = 0; index < MAX_PINNED_LIFTS; index++) await togglePinnedLift(db, `lift-${index}`)
    expect(await togglePinnedLift(db, 'one-more')).toBe(false)
  })
})
