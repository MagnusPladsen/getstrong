import { TECHNIQUE_ARTICLES } from './articles/technique'
import { TRAINING_ARTICLES } from './articles/training'
import { MINDSET_ARTICLES } from './articles/mindset'
import { HEALTH_ARTICLES } from './articles/health'
import { SUPPORT_ARTICLES } from './articles/support'

export interface HelpSource {
  label: string
  url: string
}

export type ArticleCategory = 'technique' | 'training' | 'mindset' | 'health' | 'support'

export const ARTICLE_CATEGORIES: { id: ArticleCategory; title: string }[] = [
  { id: 'technique', title: 'Technique' },
  { id: 'training', title: 'Plan your training' },
  { id: 'mindset', title: 'Mindset' },
  { id: 'health', title: 'Health' },
  { id: 'support', title: 'Support' },
]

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

export const NORWAY_HELPLINES: Helpline[] = [
  { name: 'Emergency (ambulance)', phone: '113', detail: 'If someone is in immediate danger.', url: 'https://www.helsenorge.no/en/' },
  { name: 'Legevakt (out-of-hours doctor)', phone: '116 117', detail: 'Urgent help when your GP is closed.', url: 'https://www.helsenorge.no/en/' },
  { name: 'Mental Helse Hjelpetelefonen', phone: '116 123', detail: 'Free, anonymous, open 24/7.', url: 'https://mentalhelse.no' },
  { name: 'Kirkens SOS', phone: '22 40 00 40', detail: 'Crisis line, open 24/7. Chat also available.', url: 'https://www.kirkens-sos.no' },
  { name: 'ROS — eating disorders', detail: 'Advice and support about eating disorders.', url: 'https://www.nettros.no' },
]

export const INTERNATIONAL_HELPLINE: Helpline = {
  name: 'Find A Helpline',
  detail: 'Free directory of crisis lines in over 130 countries.',
  url: 'https://findahelpline.com',
}

export const HELP_ARTICLES: HelpArticle[] = [...TECHNIQUE_ARTICLES, ...TRAINING_ARTICLES, ...MINDSET_ARTICLES, ...HEALTH_ARTICLES, ...SUPPORT_ARTICLES]

export function articlesInCategory(category: ArticleCategory): HelpArticle[] {
  return HELP_ARTICLES.filter((article) => article.category === category)
}

/** Other articles in the same group, for the end of an article. */
export function relatedArticles(article: HelpArticle, count: number): HelpArticle[] {
  return articlesInCategory(article.category)
    .filter((other) => other.slug !== article.slug)
    .slice(0, count)
}

export function findHelpArticle(slug: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((article) => article.slug === slug)
}
