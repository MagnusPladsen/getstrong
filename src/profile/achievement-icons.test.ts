import { Sparkles } from 'lucide-react'
import { ACHIEVEMENTS } from '@/xp/achievements'
import { achievementIcon, badgeValue } from './achievement-icons'

describe('badgeValue', () => {
  it.each([
    ['100ex', '100'],
    ['250PR', '250'],
    ['1000t', '1k'],
    ['26wk', '26'],
    ['2.5k', '2.5k'],
    ['BW30', '30'],
    ['2×', '2×'],
    ['PR', ''],
    ['CB', ''],
  ])('should shorten %s to %s', (short, expected) => {
    expect(badgeValue(short)).toBe(expected)
  })
})

describe('achievementIcon', () => {
  it('should give every achievement its own icon instead of the fallback', () => {
    expect(ACHIEVEMENTS.filter((achievement) => achievementIcon(achievement) === Sparkles).map((achievement) => achievement.id)).toEqual([])
  })
})
