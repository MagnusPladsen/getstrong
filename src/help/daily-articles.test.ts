import { pickDailyArticles } from './daily-articles'
import { HELP_ARTICLES } from './help-content'

describe('pickDailyArticles', () => {
  it('should pick the requested number of different articles', () => {
    const picked = pickDailyArticles('2026-12-10', 2)
    expect(new Set(picked.map((article) => article.slug)).size).toBe(2)
  })

  it('should leave out support articles', () => {
    const slugs = Array.from({ length: 30 }, (_, day) => pickDailyArticles(`2026-12-${day}`, 2)).flat().map((article) => article.category)
    expect(slugs).not.toContain('support')
  })

  it('should give the same pick for the same day', () => {
    expect(pickDailyArticles('2026-12-10', 2)).toEqual(pickDailyArticles('2026-12-10', 2))
  })

  it('should return every article when there are fewer than asked for', () => {
    expect(pickDailyArticles('2026-12-10', 3, HELP_ARTICLES.slice(0, 1))).toHaveLength(1)
  })
})
