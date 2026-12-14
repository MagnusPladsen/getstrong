import { getLocale } from '@/i18n/locale-store'
import type { Messages } from '@/i18n/messages/en'
import { t } from '@/i18n/translate'
import type { Locale } from '@/i18n/locales'
import { ARTICLES as EN_ARTICLES } from './articles/en'
import { ARTICLES as NB_ARTICLES } from './articles/nb'
import { ARTICLES as PL_ARTICLES } from './articles/pl'

export interface HelpSource {
  label: string
  url: string
}

export type ArticleCategory = 'technique' | 'training' | 'mindset' | 'health' | 'support'

export const ARTICLE_CATEGORIES: readonly ArticleCategory[] = ['technique', 'training', 'mindset', 'health', 'support']

export function categoryTitle(category: ArticleCategory): string {
  return t(`help.categories.${category}`)
}

export interface HelpArticle {
  slug: string
  title: string
  summary: string
  category: ArticleCategory
  isMentalHealth: boolean
  sections: { heading: string; paragraphs: string[] }[]
  sources: HelpSource[]
}

export interface Helpline {
  name: string
  phone?: string
  detail: string
  url: string
}

type HelplineKey = Exclude<keyof Messages['help']['helplines'], 'title' | 'urgent' | 'norway' | 'otherCountries' | 'call' | 'website' | 'websiteLabel'>

function helpline(key: HelplineKey, url: string, phone?: string): Helpline {
  return { name: t(`help.helplines.${key}.name`), detail: t(`help.helplines.${key}.detail`), url, phone }
}

export function norwayHelplines(): Helpline[] {
  return [
    helpline('emergency', 'https://www.helsenorge.no/en/', '113'),
    helpline('legevakt', 'https://www.helsenorge.no/en/', '116 117'),
    helpline('mentalHelse', 'https://mentalhelse.no', '116 123'),
    helpline('kirkensSos', 'https://www.kirkens-sos.no', '22 40 00 40'),
    helpline('ros', 'https://www.nettros.no'),
  ]
}

export function internationalHelpline(): Helpline {
  return helpline('findAHelpline', 'https://findahelpline.com')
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
