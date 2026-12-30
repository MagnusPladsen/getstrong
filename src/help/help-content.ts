/**
 * The full text of every article. It is large, so only the article page loads this file;
 * lists, links and teasers read titles and summaries from `help-content-meta.ts`.
 */
import { getLocale } from '@/i18n/locale-store'
import type { Locale } from '@/i18n/locales'
import { ARTICLES as EN_ARTICLES } from './articles/en'
import { ARTICLES as NB_ARTICLES } from './articles/nb'
import { ARTICLES as PL_ARTICLES } from './articles/pl'
import type { ArticleCategory, ArticleSummary } from './help-content-meta'

export { ARTICLE_CATEGORIES, categoryTitle, internationalHelpline, norwayHelplines } from './help-content-meta'
export type { ArticleCategory, ArticleSummary, Helpline } from './help-content-meta'

export interface HelpSource {
  label: string
  url: string
}

export interface HelpArticle extends ArticleSummary {
  sections: { heading: string; paragraphs: string[] }[]
  sources: HelpSource[]
}

const ARTICLES_BY_LOCALE: Readonly<Record<Locale, HelpArticle[]>> = { en: EN_ARTICLES, nb: NB_ARTICLES, pl: PL_ARTICLES }

/** Articles in the active language; any slug not translated yet shows in English. */
export function helpArticles(): HelpArticle[] {
  const translated = new Map(ARTICLES_BY_LOCALE[getLocale()].map((article) => [article.slug, article]))
  return EN_ARTICLES.map((article) => translated.get(article.slug) ?? article)
}

export function articlesInCategory(category: ArticleCategory): HelpArticle[] {
  return helpArticles().filter((article) => article.category === category)
}

/** Other articles in the same group, for the end of an article. */
export function relatedArticles(article: HelpArticle, count: number): HelpArticle[] {
  return articlesInCategory(article.category)
    .filter((other) => other.slug !== article.slug)
    .slice(0, count)
}

export function findHelpArticle(slug: string): HelpArticle | undefined {
  return helpArticles().find((article) => article.slug === slug)
}
