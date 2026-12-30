import type { XpProfile } from '@/xp/xp-engine'
import { isRecapExpected, isRecapUndecided, readWeekSnapshot, saveRecapShown, saveWeekSnapshot } from './home-snapshot'

const DAY_MS = 86_400_000
/** A Tuesday at noon, local time. */
const TUESDAY = new Date(2026, 11, 29, 12).getTime()
const profile = { thisWeekWorkouts: 2, weeklyGoal: 4, currentWeekStreak: 7 } as XpProfile

beforeEach(() => localStorage.clear())

test('keeps the week card numbers for a later visit in the same week', () => {
  saveWeekSnapshot(profile, TUESDAY)
  expect(readWeekSnapshot(TUESDAY + 2 * DAY_MS)).toMatchObject({ done: 2, goal: 4, streak: 7 })
})

test('does not show last week\'s count in a new week', () => {
  saveWeekSnapshot(profile, TUESDAY)
  expect(readWeekSnapshot(TUESDAY + 7 * DAY_MS)).toBeUndefined()
})

test('ignores a damaged value', () => {
  localStorage.setItem('gs-home-week', '{"weekStart":"x"')
  expect(readWeekSnapshot(TUESDAY)).toBeUndefined()
  localStorage.setItem('gs-home-week', '{"weekStart":1}')
  expect(readWeekSnapshot(TUESDAY)).toBeUndefined()
})

test('expects the recap when it showed earlier this week, only on recap days', () => {
  expect(isRecapExpected(TUESDAY)).toBe(false)
  saveRecapShown(true, TUESDAY)
  expect(isRecapExpected(TUESDAY)).toBe(true)
  expect(isRecapExpected(TUESDAY + 3 * DAY_MS)).toBe(false)
  saveRecapShown(false, TUESDAY)
  expect(isRecapExpected(TUESDAY)).toBe(false)
})

test('expects the recap on the first visit of a new week after a week with workouts', () => {
  saveWeekSnapshot(profile, TUESDAY - 7 * DAY_MS)
  expect(isRecapExpected(TUESDAY)).toBe(true)
  saveWeekSnapshot({ ...profile, thisWeekWorkouts: 0 }, TUESDAY - 7 * DAY_MS)
  expect(isRecapExpected(TUESDAY)).toBe(false)
})

test('does not know about the recap on a recap day with nothing remembered, such as the first visit after an update', () => {
  expect(isRecapUndecided(TUESDAY)).toBe(true)
  expect(isRecapUndecided(TUESDAY + 3 * DAY_MS)).toBe(false)
})

test('knows about the recap once a visit this week has shown or left it out', () => {
  saveRecapShown(true, TUESDAY)
  expect(isRecapUndecided(TUESDAY)).toBe(false)
  saveRecapShown(false, TUESDAY)
  expect(isRecapUndecided(TUESDAY)).toBe(false)
  expect(isRecapExpected(TUESDAY)).toBe(false)
  expect(isRecapUndecided(TUESDAY + 7 * DAY_MS)).toBe(true)
})

test('stays unsure when last week\'s remembered count is zero, because a workout may have been finished after that visit', () => {
  saveWeekSnapshot({ ...profile, thisWeekWorkouts: 0 }, TUESDAY - 7 * DAY_MS)
  expect(isRecapUndecided(TUESDAY)).toBe(true)
  saveWeekSnapshot(profile, TUESDAY - 7 * DAY_MS)
  expect(isRecapUndecided(TUESDAY)).toBe(false)
})
