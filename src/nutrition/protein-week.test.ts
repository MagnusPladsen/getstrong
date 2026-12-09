import { describe, expect, it } from 'vitest'
import type { JournalEntry } from '@/db/types'
import { summarizeProteinWeek } from './protein-week'

function entry(date: string, grams: number[]): JournalEntry {
  return { date, notes: '', updatedAt: 0, foods: grams.map((proteinG, index) => ({ id: `${date}-${index}`, kind: 'food', proteinG, loggedAt: 0 })) }
}

const entries = [entry('2026-12-07', [60, 80]), entry('2026-12-08', [100]), entry('2026-12-14', [500])]

describe('summarizeProteinWeek', () => {
  it('should total each day of the week and leave unlogged days at zero', () => {
    const week = summarizeProteinWeek(entries, '2026-12-07', '2026-12-09', 130)
    expect(week.days.map((day) => day.grams)).toEqual([140, 100, 0, 0, 0, 0, 0])
  })

  it('should average over logged days and count days on target among the days so far', () => {
    const week = summarizeProteinWeek(entries, '2026-12-07', '2026-12-09', 130)
    expect({ average: week.averageGrams, onTarget: week.daysOnTarget, counted: week.daysCounted }).toEqual({ average: 120, onTarget: 1, counted: 3 })
  })

  it('should count all seven days for a past week', () => {
    expect(summarizeProteinWeek(entries, '2026-11-30', '2026-12-09', 130).daysCounted).toBe(7)
  })

  it('should mark days after today as upcoming', () => {
    const week = summarizeProteinWeek(entries, '2026-12-07', '2026-12-09', 130)
    expect(week.days.map((day) => day.isUpcoming)).toEqual([false, false, false, true, true, true, true])
  })
})
