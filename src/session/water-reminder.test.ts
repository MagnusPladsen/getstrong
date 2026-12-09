import { countDueReminders } from './water-reminder'

const MINUTE_MS = 60_000

describe('countDueReminders', () => {
  it('should be zero before the first 15 minutes', () => {
    expect(countDueReminders(0, 14 * MINUTE_MS)).toBe(0)
  })

  it('should count one reminder per full 15 minutes', () => {
    expect(countDueReminders(0, 31 * MINUTE_MS)).toBe(2)
  })

  it('should be zero when the clock is before the start', () => {
    expect(countDueReminders(10 * MINUTE_MS, 0)).toBe(0)
  })
})
