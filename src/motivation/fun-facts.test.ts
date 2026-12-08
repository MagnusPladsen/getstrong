import { pickFunFact, WEIGHT_COMPARISONS } from './fun-facts'

describe('pickFunFact', () => {
  it('should give the same line for the same workout', () => {
    expect(pickFunFact('session-1', 12000, 60)).toBe(pickFunFact('session-1', 12000, 60))
  })

  it('should vary the line between workouts', () => {
    const lines = new Set(Array.from({ length: 30 }, (_, index) => pickFunFact(`session-${index}`, 12000, 60)))
    expect(lines.size).toBeGreaterThan(10)
  })

  it('should pick a comparison with a sensible count', () => {
    expect(pickFunFact('session-1', 6000 * 3, 60)).toMatch(/\b\d[\d,.]*\b/)
  })

  it('should fall back to training time when nothing was lifted', () => {
    expect(pickFunFact('session-1', 0, 44)).toBeDefined()
  })

  it('should say nothing when the workout is too short to compare', () => {
    expect(pickFunFact('seed', 0, 0.2)).toBeUndefined()
  })

  it('should say nothing when the volume is too small to compare', () => {
    expect(pickFunFact('seed', 0.01, 30)).toBeUndefined()
  })

  it('should say nothing for an empty workout', () => {
    expect(pickFunFact('session-1', 0, 0)).toBeUndefined()
  })

  it('should have plenty of comparisons to rotate through', () => {
    expect(WEIGHT_COMPARISONS.length).toBeGreaterThanOrEqual(40)
  })
})
