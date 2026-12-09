import { describe, expect, it } from 'vitest'
import { shiftWeek, weekDayKeys, weekStartKey } from './weeks'

describe('weekStartKey', () => {
  it('should return the Monday of the week', () => {
    expect(weekStartKey('2026-12-09')).toBe('2026-12-07')
  })

  it('should treat Sunday as the end of the week', () => {
    expect(weekStartKey('2026-12-13')).toBe('2026-12-07')
  })
})

describe('shiftWeek', () => {
  it('should move across a month boundary', () => {
    expect(shiftWeek('2026-12-07', -1)).toBe('2026-11-30')
  })
})

describe('weekDayKeys', () => {
  it('should list Monday to Sunday', () => {
    expect(weekDayKeys('2026-12-28')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  })
})
