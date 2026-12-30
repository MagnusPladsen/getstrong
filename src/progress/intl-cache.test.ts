import { dateFormat, numberFormat } from './intl-cache'

test('should hand back the same formatter for the same options', () => {
  expect(dateFormat({ day: 'numeric', month: 'short' })).toBe(dateFormat({ day: 'numeric', month: 'short' }))
  expect(numberFormat({ maximumFractionDigits: 1 })).toBe(numberFormat({ maximumFractionDigits: 1 }))
})

test('should build a separate formatter for other options', () => {
  expect(dateFormat({ weekday: 'short' })).not.toBe(dateFormat({ month: 'short' }))
  expect(numberFormat({ maximumFractionDigits: 1 }).format(1.25)).toBe('1.3')
  expect(numberFormat({ maximumFractionDigits: 0 }).format(1.25)).toBe('1')
})
