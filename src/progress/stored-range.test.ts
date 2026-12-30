import { RANGE_STORAGE_KEY, readStoredRange, storeRange } from './stored-range'

beforeEach(() => localStorage.clear())

test('should default to 4 weeks', () => {
  expect(readStoredRange()).toBe('4w')
})

test('should remember the range picked last on this device', () => {
  storeRange('3m')
  expect(readStoredRange()).toBe('3m')
})

test('should ignore a stored value that is not a range', () => {
  localStorage.setItem(RANGE_STORAGE_KEY, '2y')
  expect(readStoredRange()).toBe('4w')
})
