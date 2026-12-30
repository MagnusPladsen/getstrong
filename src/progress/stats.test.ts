import { buildBuckets, countWeekStreak, localDayKey, periodFor, summarize, type SessionTotals } from './stats'

function workout(startedAt: number, volumeKg = 1000, minutes = 60): SessionTotals {
  return { startedAt, volumeKg, minutes }
}

/** Wednesday 9 December 2026, noon. */
const now = new Date(2026, 11, 9, 12).getTime()
const monday = new Date(2026, 11, 7).getTime()

describe('periodFor', () => {
  it('should start the week range on Monday and compare with last week up to the same moment', () => {
    const period = periodFor('1w', now, now)
    expect(period).toMatchObject({ from: monday, to: now, bucket: 'day' })
    expect(period.previous).toEqual({ from: new Date(2026, 10, 30).getTime(), to: new Date(2026, 11, 2, 12).getTime() })
  })

  it('should cover this week and the three before for 4 weeks, with the 4 weeks before to compare', () => {
    const period = periodFor('4w', now, now)
    expect(period.from).toBe(new Date(2026, 10, 16).getTime())
    expect(period.previous).toEqual({ from: new Date(2026, 9, 19).getTime(), to: new Date(2026, 10, 11, 12).getTime() })
  })

  it('should cover twelve calendar months for a year and compare with the same dates a year earlier', () => {
    const period = periodFor('1y', now, now)
    expect(period).toMatchObject({ from: new Date(2026, 0, 1).getTime(), bucket: 'month' })
    expect(period.previous).toEqual({ from: new Date(2025, 0, 1).getTime(), to: new Date(2025, 11, 9, 12).getTime() })
  })

  it('should have nothing to compare all time with, and use months for a long history', () => {
    const short = periodFor('all', now, now - 10 * 86_400_000)
    expect(short.bucket).toBe('week')
    expect(short.previous).toBeUndefined()
    expect(periodFor('all', now, new Date(2025, 2, 14).getTime())).toMatchObject({ bucket: 'month', from: new Date(2025, 2, 1).getTime() })
  })
})

describe('buildBuckets', () => {
  it('should make one bucket per week, the current one last', () => {
    const period = periodFor('4w', now, now)
    const buckets = buildBuckets([], period.from, now, period.bucket)
    expect(buckets).toHaveLength(4)
    expect(buckets.at(-1)?.start).toBe(monday)
  })

  it('should make one bucket per day up to today for the week range', () => {
    expect(buildBuckets([], monday, now, 'day')).toHaveLength(3)
  })

  it('should make twelve month buckets for a year', () => {
    const period = periodFor('1y', now, now)
    expect(buildBuckets([], period.from, now, period.bucket)).toHaveLength(12)
  })

  it('should add workouts to the week they started in', () => {
    const buckets = buildBuckets([workout(now - 3600_000), workout(now - 7200_000)], periodFor('4w', now, now).from, now, 'week')
    expect(buckets.at(-1)?.workouts).toBe(2)
  })
})

describe('summarize', () => {
  it('should total volume and average the workout length', () => {
    expect(summarize([workout(now - 1, 500, 40), workout(now - 2, 700, 60)])).toEqual({ workouts: 2, volumeKg: 1200, minutes: 100, averageMinutes: 50 })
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
