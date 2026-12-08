import { pickQuote, QUOTES } from './quotes'

describe('pickQuote', () => {
  it('should return the same quote for the same seed', () => {
    expect(pickQuote('2026-12-08')).toBe(pickQuote('2026-12-08'))
  })

  it('should always return one of the quotes', () => {
    expect(QUOTES).toContain(pickQuote('any-seed'))
  })

  it('should vary across seeds', () => {
    const picks = new Set(Array.from({ length: 30 }, (_, day) => pickQuote(`2026-12-${day}`)))
    expect(picks.size).toBeGreaterThan(5)
  })
})
