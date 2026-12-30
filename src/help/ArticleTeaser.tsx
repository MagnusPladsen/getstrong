import { ChevronRight, Newspaper } from 'lucide-react'
import { Link } from 'react-router'
import { findArticleSummary } from './help-content-meta'
import { t } from '@/i18n/translate'

/** A small "Read" link to one article, placed on the screen it relates to. */
export function ArticleTeaser({ slug }: { slug: string }) {
  const article = findArticleSummary(slug)
  if (!article) return null
  return (
    <Link to={`/articles/${article.slug}`} className="flex min-h-14 items-center gap-3 rounded-xl bg-card px-4 py-2 hover:bg-secondary">
      <Newspaper aria-hidden="true" className="size-5 shrink-0 text-primary" />
      <span className="flex flex-1 flex-col">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('help.articles.read')}</span>
        <span className="font-medium">{article.title}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  )
}
