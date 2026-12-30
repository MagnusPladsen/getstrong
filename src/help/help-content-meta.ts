import { getLocale } from '@/i18n/locale-store'
import type { Messages } from '@/i18n/messages/en'
import { t } from '@/i18n/translate'
import { ARTICLE_SUMMARIES } from './article-summaries'

export type ArticleCategory = 'technique' | 'training' | 'mindset' | 'health' | 'support'

export const ARTICLE_CATEGORIES: readonly ArticleCategory[] = ['technique', 'training', 'mindset', 'health', 'support']

export function categoryTitle(category: ArticleCategory): string {
  return t(`help.categories.${category}`)
}

/**
 * What lists and links show of an article. The full text lives in `help-content.ts` and is only loaded
 * with the article page, so every other screen stays small.
 */
export interface ArticleSummary {
  slug: string
  title: string
  summary: string
  category: ArticleCategory
  isMentalHealth: boolean
}

/** Summaries in the active language; any slug not translated yet shows in English. */
export function articleSummaries(): readonly ArticleSummary[] {
  const translated = new Map(ARTICLE_SUMMARIES[getLocale()].map((article) => [article.slug, article]))
  return ARTICLE_SUMMARIES.en.map((article) => translated.get(article.slug) ?? article)
}

export function summariesInCategory(category: ArticleCategory): ArticleSummary[] {
  return articleSummaries().filter((article) => article.category === category)
}

/** Other articles in the same group, for the end of an article. */
export function relatedSummaries(article: ArticleSummary, count: number): ArticleSummary[] {
  return summariesInCategory(article.category)
    .filter((other) => other.slug !== article.slug)
    .slice(0, count)
}

export function findArticleSummary(slug: string): ArticleSummary | undefined {
  return articleSummaries().find((article) => article.slug === slug)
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
