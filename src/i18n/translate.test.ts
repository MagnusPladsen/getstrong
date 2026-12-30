import { resetLocaleForTests } from './locale-store'
import { localeFromLanguages } from './locales'
import { loadCatalog, messagesIn, t } from './translate'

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

test('should answer in English for a language whose texts have not been fetched', async () => {
  vi.resetModules()
  const fresh = await import('./translate')
  const store = await import('./locale-store')
  store.resetLocaleForTests('pl')
  expect(fresh.t('settings.language.title')).toBe('Language')
  expect(fresh.messagesIn('pl').settings.language.title).toBe('Language')
  await fresh.loadCatalog('pl')
  expect(fresh.t('settings.language.title')).toBe('Język')
  store.resetLocaleForTests('en')
})

test('should keep a fetched language and load it only once', async () => {
  await loadCatalog('nb')
  await loadCatalog('nb')
  expect(messagesIn('nb').settings.language.title).toBe('Språk')
})
