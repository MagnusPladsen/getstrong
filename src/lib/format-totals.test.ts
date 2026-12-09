import { describe, expect, it } from 'vitest'
import { formatTrainingTime, formatWeekStreak } from './format-totals'

describe('formatWeekStreak', () => {
  it('should say there is no streak yet when it is zero', () => {
    expect(formatWeekStreak(0)).toBe('No streak yet')
  })

  it('should show the weeks when there is a streak', () => {
    expect(formatWeekStreak(3)).toBe('3-week streak')
  })
})

describe('formatTrainingTime', () => {
  it('should show minutes when under an hour', () => {
    expect(formatTrainingTime(1)).toBe('1 min')
  })

  it('should show hours from an hour up', () => {
    expect(formatTrainingTime(150)).toBe('2.5 h')
  })
})
