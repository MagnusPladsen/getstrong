import type { JournalEntry } from '@/db/types'
import { calculateDailyProtein, dailyProteinTarget, latestBodyweightKg, totalProtein } from './protein'

function entry(date: string, bodyweightKg?: number): JournalEntry {
  return { date, bodyweightKg, notes: '', updatedAt: 0 }
}

describe('calculateDailyProtein', () => {
  it('should use 1.6 g/kg for building muscle, rounded to 5 g', () => {
    expect(calculateDailyProtein(80, 'muscle')).toBe(130)
  })

  it('should use 2.2 g/kg when cutting', () => {
    expect(calculateDailyProtein(80, 'cutting')).toBe(175)
  })
})

describe('latestBodyweightKg', () => {
  it('should return the newest weigh-in, skipping days without one', () => {
    expect(latestBodyweightKg([entry('2026-12-01', 82), entry('2026-12-08'), entry('2026-12-05', 80)])).toBe(80)
  })
})

describe('dailyProteinTarget', () => {
  it('should follow the latest journal weigh-in over the saved weight', () => {
    expect(dailyProteinTarget({ goal: 'muscle', bodyweightKg: 100 }, [entry('2026-12-08', 70)])).toBe(110)
  })

  it('should fall back to the saved weight without weigh-ins', () => {
    expect(dailyProteinTarget({ goal: 'muscle', bodyweightKg: 100 }, [])).toBe(160)
  })
})

describe('totalProtein', () => {
  it('should add protein and ignore logs without it', () => {
    expect(totalProtein([
      { id: 'a', kind: 'food', proteinG: 31.4, loggedAt: 0 },
      { id: 'b', kind: 'creatine', amountG: 5, loggedAt: 0 },
      { id: 'c', kind: 'protein_shake', proteinG: 25, loggedAt: 0 },
    ])).toBe(56)
  })
})
