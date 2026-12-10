import { describeHighFiveCount, describeReceivedHighFive, highFiveKey, highFiversForWorkout, isHighFived, parseHighFiveCounts, parseHighFiveRows, receivedHighFives, type HighFive } from './high-fives'

const DAY = 86_400_000
const NOW = 100 * DAY

function highFive(overrides: Partial<HighFive>): HighFive {
  return { friendId: 'f1', isMine: false, username: 'anna', kind: 'workout', at: 5, createdAt: NOW - DAY, ...overrides }
}

describe('parseHighFiveRows', () => {
  it('should read server rows into high-fives', () => {
    const rows = [{ friendship_id: 'f1', is_mine: true, username: 'anna', target_kind: 'level', target_at: '42', created_at: '2026-12-10T10:00:00Z' }]
    expect(parseHighFiveRows(rows)).toEqual([
      { friendId: 'f1', isMine: true, username: 'anna', kind: 'level', at: 42, createdAt: Date.parse('2026-12-10T10:00:00Z') },
    ])
  })

  it('should drop rows with unknown kinds or missing fields', () => {
    expect(parseHighFiveRows([{ friendship_id: 'f1', username: 'a', target_kind: 'hack', target_at: 1, created_at: 'x' }, null])).toEqual([])
  })
})

describe('isHighFived', () => {
  it('should only count high-fives you gave on that exact target', () => {
    const highFives = [highFive({ isMine: true }), highFive({ isMine: false, at: 9 })]
    expect([isHighFived(highFives, 'f1', { kind: 'workout', at: 5 }), isHighFived(highFives, 'f1', { kind: 'workout', at: 9 })]).toEqual([true, false])
  })
})

describe('receivedHighFives', () => {
  it('should list high-fives from the last week, newest first', () => {
    const received = receivedHighFives(
      [highFive({ createdAt: NOW - 2 * DAY }), highFive({ createdAt: NOW - 10 * DAY }), highFive({ isMine: true }), highFive({ createdAt: NOW - DAY, at: 6 })],
      NOW,
    )
    expect(received.map((item) => item.createdAt)).toEqual([NOW - DAY, NOW - 2 * DAY])
  })
})

describe('describeReceivedHighFive', () => {
  it('should say who high-fived what', () => {
    expect(describeReceivedHighFive(highFive({ kind: 'level' }))).toBe('@anna high-fived your level-up')
  })
})

describe('highFiversForWorkout', () => {
  it('should list each friend once for a workout and what it brought', () => {
    const highFives = [
      highFive({ username: 'bodil', kind: 'level', at: 5, createdAt: 3 }),
      highFive({ username: 'anna', kind: 'workout', at: 5, createdAt: 1 }),
      highFive({ username: 'anna', kind: 'records', at: 5, createdAt: 2 }),
      highFive({ username: 'cleo', kind: 'workout', at: 9 }),
      highFive({ username: 'me', kind: 'workout', at: 5, isMine: true }),
    ]
    expect(highFiversForWorkout(highFives, 5)).toEqual(['anna', 'bodil'])
  })
})

describe('describeHighFiveCount', () => {
  it('should say you and how many others', () => {
    expect([describeHighFiveCount(0, false), describeHighFiveCount(1, true), describeHighFiveCount(2, true), describeHighFiveCount(4, true), describeHighFiveCount(3, false)])
      .toEqual(['', 'You high-fived', 'You and 1 other', 'You and 3 others', '3 high-fives'])
  })
})

describe('parseHighFiveCounts', () => {
  it('should key totals by friend and target, dropping bad rows', () => {
    const rows = [{ friendship_id: 'f1', target_kind: 'workout', target_at: '5', total: 2 }, { friendship_id: 'f1', target_kind: 'hack', target_at: 1, total: 1 }]
    expect(parseHighFiveCounts(rows)).toEqual({ [highFiveKey('f1', { kind: 'workout', at: 5 })]: 2 })
  })
})
