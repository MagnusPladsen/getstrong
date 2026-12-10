import type { HighFive } from '@/social/high-fives'
import { countLastWeekHighFives, formatHighFiveNote, isLastWeekRecapDay, lastWeekMoment } from './last-week'

const MONDAY = new Date(2026, 11, 7, 9).getTime()
const THURSDAY = new Date(2026, 11, 10, 9).getTime()

function highFive(createdAt: number, isMine = false): HighFive {
  return { friendId: 'f', isMine, username: 'anna', kind: 'workout', at: 1, createdAt }
}

describe('last week recap on Home', () => {
  it('should show from Monday to Wednesday only', () => {
    expect([isLastWeekRecapDay(MONDAY), isLastWeekRecapDay(THURSDAY)]).toEqual([true, false])
  })

  it('should point into the week before', () => {
    expect(new Date(lastWeekMoment(MONDAY)).getDate()).toBe(6)
  })

  it('should count only high-fives you got last week', () => {
    const lastWeek = new Date(2026, 11, 3).getTime()
    const thisWeek = new Date(2026, 11, 7, 8).getTime()
    const older = new Date(2026, 10, 25).getTime()
    expect(countLastWeekHighFives([highFive(lastWeek), highFive(lastWeek, true), highFive(thisWeek), highFive(older)], MONDAY)).toBe(1)
  })

  it('should leave the note out when there were none', () => {
    expect([formatHighFiveNote(0), formatHighFiveNote(1), formatHighFiveNote(3)]).toEqual([undefined, '1 high-five from friends', '3 high-fives from friends'])
  })
})
