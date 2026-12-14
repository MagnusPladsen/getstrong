import { resetLocaleForTests } from './locale-store'
import { localeFromLanguages } from './locales'
import { t } from './translate'

afterEach(() => resetLocaleForTests('en'))

test('should pick Norwegian bokmål for any Norwegian browser language', () => {
  expect(localeFromLanguages(['nn-NO'])).toBe('nb')
  expect(localeFromLanguages(['no'])).toBe('nb')
  expect(localeFromLanguages(['sv-SE', 'pl-PL'])).toBe('pl')
  expect(localeFromLanguages(['de-DE'])).toBe('en')
})

test('should read the active language and fall back to the key when missing', () => {
  expect(t('settings.language.title')).toBe('Language')
  resetLocaleForTests('nb')
  expect(t('settings.language.title')).toBe('Språk')
  resetLocaleForTests('pl')
  expect(t('settings.language.title')).toBe('Język')
})
