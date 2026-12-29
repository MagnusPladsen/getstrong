import { formatRelativeDay } from './relative-day'

const NOON = new Date(2026, 11, 29, 12, 0).getTime()

test('should say Today for a workout earlier the same day', () => {
  expect(formatRelativeDay(new Date(2026, 11, 29, 6, 30).getTime(), NOON)).toBe('Today')
})

test('should say Yesterday for a late workout the day before, even if under 24 hours ago', () => {
  expect(formatRelativeDay(new Date(2026, 11, 28, 23, 0).getTime(), NOON)).toBe('Yesterday')
})

test('should count calendar days for the past week', () => {
  expect(formatRelativeDay(new Date(2026, 11, 26, 18, 0).getTime(), NOON)).toBe('3 days ago')
})

test('should switch to a date after a week', () => {
  expect(formatRelativeDay(new Date(2026, 11, 20, 18, 0).getTime(), NOON)).toMatch(/20 Dec/)
})
