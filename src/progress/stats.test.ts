import type { Exercise, Session, SetEntry } from '@/db/types'
import type { FinishedSessionSummary } from '@/session/session-repo'
import { buildBuckets, countSetsByGroup, countWeekStreak, localDayKey, rangeStart, summarize } from './stats'

function summary(startedAt: number, volumeKg = 1000, minutes = 60): FinishedSessionSummary {
  const session = { id: String(startedAt), name: 'W', startedAt, endedAt: startedAt + minutes * 60_000, comment: '' } as Session
  return { session, durationMs: minutes * 60_000, exerciseCount: 3, volumeKg }
}

const now = new Date(2026, 11, 9, 12).getTime()

describe('buildBuckets', () => {
  it('should make one bucket per week for short ranges', () => {
    expect(buildBuckets([], rangeStart('4w', now, now), now)).toHaveLength(5)
  })

  it('should switch to months for a year', () => {
    expect(buildBuckets([], rangeStart('1y', now, now), now).length).toBeLessThanOrEqual(13)
  })

  it('should add workouts to the week they started in', () => {
    const buckets = buildBuckets([summary(now - 3600_000), summary(now - 7200_000)], rangeStart('4w', now, now), now)
    expect(buckets.at(-1)?.workouts).toBe(2)
  })
})

describe('summarize', () => {
  it('should total volume and average the workout length', () => {
    const buckets = buildBuckets([summary(now - 1, 500, 40), summary(now - 2, 700, 60)], rangeStart('4w', now, now), now)
    expect(summarize(buckets)).toEqual({ workouts: 2, volumeKg: 1200, minutes: 100, averageMinutes: 50 })
  })
})

describe('countSetsByGroup', () => {
  it('should count working sets per muscle group', () => {
    const exercises = new Map([['bench', { id: 'bench', group: 'chest' } as Exercise]])
    const set = { exerciseId: 'bench', done: true } as SetEntry
    expect(countSetsByGroup([set, set, { ...set, kind: 'warmup' }], exercises)).toEqual([{ group: 'chest', sets: 2 }])
  })
})

describe('countWeekStreak', () => {
  const day = 86_400_000

  it('should count weeks in a row with training', () => {
    const days = new Set([localDayKey(now), localDayKey(now - 7 * day), localDayKey(now - 14 * day)])
    expect(countWeekStreak(days, now)).toBe(3)
  })

  it('should not break the streak for a week still in progress', () => {
    expect(countWeekStreak(new Set([localDayKey(now - 7 * day)]), now)).toBe(1)
  })
})
