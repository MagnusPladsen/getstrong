import { LOCALES, type Locale } from '@/i18n/locales'
import { resetLocaleForTests } from '@/i18n/locale-store'
import { ARTICLE_SUMMARIES } from './article-summaries'
import { ARTICLES as EN } from './articles/en'
import { ARTICLES as NB } from './articles/nb'
import { ARTICLES as PL } from './articles/pl'
import { helpArticles, type HelpArticle } from './help-content'
import { articleSummaries, findArticleSummary, relatedSummaries } from './help-content-meta'

const ARTICLES: Readonly<Record<Locale, HelpArticle[]>> = { en: EN, nb: NB, pl: PL }

afterEach(() => resetLocaleForTests())

test.each(LOCALES)('should match the %s article files; if not, run `bun src/help/build-article-summaries.ts`', (locale) => {
  const expected = ARTICLES[locale].map(({ slug, category, isMentalHealth, title, summary }) => ({ slug, category, isMentalHealth, title, summary }))
  expect(ARTICLE_SUMMARIES[locale]).toEqual(expected)
})

test.each(LOCALES)('should list the same articles in the same order as the full texts in %s', (locale) => {
  resetLocaleForTests(locale)
  expect(articleSummaries().map((article) => article.title)).toEqual(helpArticles().map((article) => article.title))
})

test('should find a summary by slug and leave the article itself out of its related list', () => {
  const article = findArticleSummary('warming-up')
  expect(article?.title).toBe('How to warm up')
  const related = relatedSummaries(article!, 3)
  expect(related).toHaveLength(3)
  expect(related.every((other) => other.category === 'technique' && other.slug !== 'warming-up')).toBe(true)
})
