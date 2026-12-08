import { buildMonthGrid, compareMonths, shiftMonth } from './calendar'

describe('buildMonthGrid', () => {
  it('should start on Monday and pad to whole weeks', () => {
    const grid = buildMonthGrid({ year: 2026, month: 11 })
    expect(grid.slice(0, 2)).toEqual([null, '2026-12-01'])
    expect(grid.length % 7).toBe(0)
    expect(grid.filter(Boolean)).toHaveLength(31)
  })

  it('should need no leading blanks when the month starts on a Monday', () => {
    expect(buildMonthGrid({ year: 2026, month: 5 })[0]).toBe('2026-06-01')
  })
})

describe('shiftMonth', () => {
  it('should roll over the year in both directions', () => {
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 })
    expect(shiftMonth({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 })
  })

  it('should order months by year first', () => {
    expect(compareMonths({ year: 2025, month: 11 }, { year: 2026, month: 0 })).toBeLessThan(0)
  })
})
