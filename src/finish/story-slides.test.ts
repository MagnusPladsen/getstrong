import type { FinishData } from './finish-data'
import { buildStorySlides, percentChange, slideIndexForTile } from './story-slides'

function finishData(overrides: Partial<FinishData> = {}, xp: Partial<FinishData['workoutXp']> = {}): FinishData {
  return {
    session: { id: 's1', name: 'Push Day', startedAt: 0, endedAt: 1, comment: '' },
    workoutXp: {
      sessionId: 's1', sessionName: 'Push Day', startedAt: 0, isCounted: true, lines: [], xp: 100, xpBefore: 0,
      records: [], achievementIds: [], dayStreak: 1, weekStreak: 0, isWeeklyGoalHit: false, ...xp,
    },
    totals: { durationMs: 3_600_000, volumeKg: 5000, sets: 15 },
    muscles: [],
    achievements: [],
    weekWorkouts: 1,
    weeklyGoal: 3,
    ...overrides,
  }
}

describe('buildStorySlides', () => {
  it('should show only the goals slide when nothing else happened', () => {
    expect(buildStorySlides(finishData())).toEqual(['goals'])
  })

  it('should put the level slide first-ish when the workout crosses a level', () => {
    expect(buildStorySlides(finishData({}, { xpBefore: 150, xp: 100 }))).toEqual(['level', 'goals'])
  })

  it('should order every slide from records to muscles', () => {
    const data = finishData(
      {
        previous: { durationMs: 1, volumeKg: 1, sets: 1, startedAt: 0 },
        muscles: [{ muscle: 'chest', sets: 3 }],
      },
      { records: [{ exercise: {} as never, bestSet: {} as never }], xpBefore: 150, weekStreak: 2 },
    )
    expect(buildStorySlides(data)).toEqual(['records', 'level', 'beatLast', 'streak', 'goals', 'muscles'])
  })
})

describe('slideIndexForTile', () => {
  it('should fall back to the next best slide when the matching one is missing', () => {
    expect(slideIndexForTile(['goals', 'muscles'], 'volume')).toBe(0)
  })

  it('should open the sets tile at the muscles slide', () => {
    expect(slideIndexForTile(['goals', 'muscles'], 'sets')).toBe(1)
  })
})

describe('percentChange', () => {
  it('should return undefined when there is nothing to compare with', () => {
    expect(percentChange(10, 0)).toBeUndefined()
  })

  it('should round the change to a whole percent', () => {
    expect(percentChange(115, 100)).toBe(15)
  })
})
