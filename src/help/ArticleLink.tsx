import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { ArticleSummary } from './help-content-meta'

/** A row linking to one article, with its title and one-line summary. */
export function ArticleLink({ article }: { article: ArticleSummary }) {
  return (
    <Link to={`/articles/${article.slug}`} className="flex min-h-14 items-center justify-between gap-3 border-b border-border py-3">
      <span className="flex flex-col">
        <span className="font-medium">{article.title}</span>
        <span className="text-sm text-muted-foreground">{article.summary}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  )
}
