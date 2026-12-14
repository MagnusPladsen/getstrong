import { ARTICLES as EN } from './en'
import { ARTICLES as NB } from './nb'
import { ARTICLES as PL } from './pl'

test.each([['nb', NB], ['pl', PL]] as const)('should have every English article in %s with the same slug, category and sources', (_locale, articles) => {
  expect(articles.map((article) => article.slug)).toEqual(EN.map((article) => article.slug))
  articles.forEach((article, index) => {
    expect(article.category).toBe(EN[index].category)
    expect(article.isMentalHealth).toBe(EN[index].isMentalHealth)
    expect(article.sources).toEqual(EN[index].sources)
  })
})

test.each([['en', EN], ['nb', NB], ['pl', PL]] as const)('should keep %s article text free of em dashes', (_locale, articles) => {
  const text = JSON.stringify(articles.map(({ title, summary, sections }) => ({ title, summary, sections })))
  expect(text).not.toContain('—')
})
