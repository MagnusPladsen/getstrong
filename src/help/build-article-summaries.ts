/**
 * Writes `article-summaries.ts` from the article files, so screens that only link to an article
 * do not have to load every article's text. Run it after changing an article's title, summary,
 * group or slug, or after adding or removing an article:
 *
 *   bun src/help/build-article-summaries.ts
 */
import { writeFileSync } from 'node:fs'
import { LOCALES, type Locale } from '../i18n/locales'
import { ARTICLES as EN } from './articles/en'
import { ARTICLES as NB } from './articles/nb'
import { ARTICLES as PL } from './articles/pl'
import type { HelpArticle } from './help-content'

const ARTICLES: Readonly<Record<Locale, HelpArticle[]>> = { en: EN, nb: NB, pl: PL }
const OUTPUT = new URL('./article-summaries.ts', import.meta.url)

function quote(text: string): string {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

function summaryLine({ slug, category, isMentalHealth, title, summary }: HelpArticle): string {
  return `    { slug: ${quote(slug)}, category: ${quote(category)}, isMentalHealth: ${isMentalHealth}, title: ${quote(title)}, summary: ${quote(summary)} },`
}

const lines = [
  '/** Written by `bun src/help/build-article-summaries.ts` from the files in `./articles`. Do not edit by hand. */',
  "import type { Locale } from '@/i18n/locales'",
  "import type { ArticleSummary } from './help-content-meta'",
  '',
  'export const ARTICLE_SUMMARIES: Readonly<Record<Locale, readonly ArticleSummary[]>> = {',
  ...LOCALES.flatMap((locale) => [`  ${locale}: [`, ...ARTICLES[locale].map(summaryLine), '  ],']),
  '}',
  '',
]

writeFileSync(OUTPUT, lines.join('\n'))
