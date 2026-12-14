import { resetLocaleForTests } from '@/i18n/locale-store'
import { LOCALES } from '@/i18n/locales'
import { ACHIEVEMENTS } from './achievements'
import { RANKS } from './levels'

afterEach(() => resetLocaleForTests('en'))

describe('achievement text', () => {
  it.each(LOCALES)('should have a name and description for every achievement in %s', (locale) => {
    resetLocaleForTests(locale)
    const missing = ACHIEVEMENTS.filter((achievement) => achievement.name === achievement.id || achievement.description === '')
    expect(missing.map((achievement) => achievement.id)).toEqual([])
  })

  it('should fill in the target number in English', () => {
    expect(ACHIEVEMENTS.find((achievement) => achievement.id === 'sets-10000')?.name).toBe('10,000 sets')
  })

  it('should fill in the target number when the language switches to Polish', () => {
    const sets = ACHIEVEMENTS.find((achievement) => achievement.id === 'sets-10000')
    resetLocaleForTests('pl')
    expect(sets?.name.replace(/\s/g, ' ')).toBe('10 000 serii')
  })

  it('should translate rank names when read', () => {
    resetLocaleForTests('nb')
    expect(RANKS[1].name).toBe('Jern')
  })
})
