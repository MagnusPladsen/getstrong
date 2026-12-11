import type { ProfileSnapshot, SharedWorkout } from './profile-snapshot'
import type { Friend } from './social-api'
import { buildWeekBoard, formatBoardWorkouts } from './week-board'

const THURSDAY = new Date(2026, 11, 10, 12).getTime()
const THIS_WEEK = new Date(2026, 11, 8, 9).getTime()
const LAST_WEEK = new Date(2026, 11, 3, 9).getTime()

function workout(startedAt: number, minutes = 40): SharedWorkout {
  return { name: 'Push', startedAt, minutes, exerciseCount: 3, exercises: [] }
}

function friend(username: string, recentWorkouts: SharedWorkout[], status: Friend['status'] = 'accepted'): Friend {
  const snapshot: ProfileSnapshot = {
    level: 1, rank: 'Rookie', weekStreak: 0, workouts: 0, minutes: 0, records: 0, achievementsEarned: 0, latestAchievementIds: [], milestones: [], recentWorkouts,
  }
  return { id: username, username, status, isIncoming: false, snapshot }
}

describe('buildWeekBoard', () => {
  it('should rank by this week’s workouts, ignoring last week', () => {
    const board = buildWeekBoard({ workouts: 1, minutes: 30 }, [friend('anna', [workout(THIS_WEEK), workout(THIS_WEEK), workout(LAST_WEEK)]), friend('bodil', [workout(LAST_WEEK)])], THURSDAY)
    expect(board.map((row) => [row.username, row.workouts])).toEqual([['anna', 2], ['You', 1], ['bodil', 0]])
  })

  it('should break ties by minutes trained', () => {
    const board = buildWeekBoard({ workouts: 1, minutes: 30 }, [friend('anna', [workout(THIS_WEEK, 60)])], THURSDAY)
    expect(board.map((row) => row.username)).toEqual(['anna', 'You'])
  })

  it('should leave out pending requests and private profiles', () => {
    const hidden = { ...friend('cleo', [workout(THIS_WEEK)]), snapshot: undefined }
    const board = buildWeekBoard({ workouts: 0, minutes: 0 }, [friend('dora', [workout(THIS_WEEK)], 'pending'), hidden], THURSDAY)
    expect(board.map((row) => row.username)).toEqual(['You'])
  })

  it('should say "5+" when every shared workout is from this week', () => {
    const board = buildWeekBoard({ workouts: 0, minutes: 0 }, [friend('anna', Array.from({ length: 5 }, () => workout(THIS_WEEK)))], THURSDAY)
    expect(formatBoardWorkouts(board[0])).toBe('5+ workouts')
  })
})
