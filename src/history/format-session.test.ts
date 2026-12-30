import { resetLocaleForTests } from '@/i18n/locale-store'
import { formatMonthHeading, formatSessionDay, formatVolume } from './format-session'

const NEW_YEARS_EVE = new Date(2026, 11, 31, 12).getTime()

afterEach(() => resetLocaleForTests())

describe('format-session', () => {
  it('should write a workout day without a comma', () => {
    expect(formatSessionDay(NEW_YEARS_EVE)).toBe('Thu 31 Dec')
  })

  it('should start a month heading with a capital letter in every language', () => {
    expect(formatMonthHeading(NEW_YEARS_EVE)).toBe('December 2026')
    resetLocaleForTests('nb')
    expect(formatMonthHeading(NEW_YEARS_EVE)).toBe('Desember 2026')
  })

  it('should group thousands the way the language does and convert to pounds', () => {
    expect(formatVolume(12_345.6, 'kg')).toBe('12,346 kg')
    expect(formatVolume(1000, 'lb')).toBe('2,205 lb')
    resetLocaleForTests('nb')
    expect(formatVolume(12_345.6, 'kg')).toBe(`${(12_346).toLocaleString('nb-NO')} kg`)
  })

  it('should follow a language switch after the first call', () => {
    expect(formatSessionDay(NEW_YEARS_EVE)).toBe('Thu 31 Dec')
    resetLocaleForTests('pl')
    expect(formatSessionDay(NEW_YEARS_EVE)).toBe(new Intl.DateTimeFormat('pl-PL', { weekday: 'short', day: 'numeric', month: 'short' }).format(NEW_YEARS_EVE).replace(',', ''))
  })
})
