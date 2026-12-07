import { formatElapsed, parseDuration, parseNumberInput } from './parse-number'

test.each([
  ['82,5', 82.5],
  ['82.5', 82.5],
  [' 100 ', 100],
  ['', undefined],
  ['abc', undefined],
  ['1.2.3', undefined],
  ['-5', undefined],
])('parseNumberInput(%j) -> %j', (raw, out) => expect(parseNumberInput(raw)).toBe(out))

test('parseDuration', () => {
  expect(parseDuration('90')).toBe(90)
  expect(parseDuration('1:30')).toBe(90)
  expect(parseDuration('1:02:00')).toBe(3720)
  expect(parseDuration(' 0:45 ')).toBe(45)
})

test.each(['', 'abc', '1:75', '1::2', '1:2:3:4', '1,5:00'])('parseDuration(%j) is undefined', (raw) =>
  expect(parseDuration(raw)).toBeUndefined(),
)

test('formatElapsed', () => {
  expect(formatElapsed(2535000)).toBe('42:15')
  expect(formatElapsed(3723000)).toBe('1:02:03')
  expect(formatElapsed(5999)).toBe('0:05')
  expect(formatElapsed(-1000)).toBe('0:00')
})
