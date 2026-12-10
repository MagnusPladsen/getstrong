import { hashString } from '@/motivation/quotes'
import { HELP_ARTICLES, type HelpArticle } from './help-content'

/** Articles for the Home Read section: a different, consecutive pair each day, leaving out support pages. */
export function pickDailyArticles(seed: string, count: number, articles: HelpArticle[] = HELP_ARTICLES): HelpArticle[] {
  const pool = articles.filter((article) => article.category !== 'support')
  if (pool.length <= count) return pool
  const start = hashString(seed) % pool.length
  return Array.from({ length: count }, (_, offset) => pool[(start + offset) % pool.length])
}
