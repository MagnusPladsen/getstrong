import { Link, useParams } from 'react-router'
import { ArticleLink } from './ArticleLink'
import { ARTICLE_CATEGORIES, findHelpArticle, relatedArticles, type ArticleCategory } from './help-content'
import { HelplineList } from './HelplineList'
import { BackButton } from '@/components/BackButton'
import { NotFoundMessage } from '@/components/NotFoundMessage'

const MEDICAL_DISCLAIMER =
  'This page is general information, not medical advice. If you are struggling, talk to a doctor or contact one of the helplines below.'

const RELATED_ARTICLE_COUNT = 3

function categoryTitle(category: ArticleCategory): string {
  return ARTICLE_CATEGORIES.find((entry) => entry.id === category)?.title ?? 'Articles'
}

export default function HelpArticlePage() {
  const { slug = '' } = useParams()
  const article = findHelpArticle(slug)

  if (!article) {
    return <NotFoundMessage title="Page not found" backTo="/articles" backLabel="All articles" />
  }

  const related = relatedArticles(article, RELATED_ARTICLE_COUNT)

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 p-4">
      <BackButton fallback="/articles" label="Articles" />
      <h1 className="text-2xl font-bold">{article.title}</h1>
      {article.isMentalHealth && (
        <p role="note" className="rounded-xl border border-border bg-card p-3 text-sm">
          {MEDICAL_DISCLAIMER}
        </p>
      )}
      {article.sections.map((section) => (
        <section key={section.heading} aria-label={section.heading} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="leading-relaxed">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
      {article.sources.length > 0 && (
        <section aria-label="Sources" className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Sources</h2>
          <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-muted-foreground">
            {article.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-block py-2 underline">
                  {source.label}
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}
      {article.isMentalHealth && <HelplineList />}
      {related.length > 0 && (
        <section aria-label="More articles" className="flex flex-col">
          <h2 className="text-lg font-semibold">More in {categoryTitle(article.category)}</h2>
          <ul className="flex flex-col">
            {related.map((other) => (
              <li key={other.slug}>
                <ArticleLink article={other} />
              </li>
            ))}
          </ul>
          <Link to="/articles" className="flex min-h-11 items-center text-sm font-medium text-primary">All articles ›</Link>
        </section>
      )}
    </main>
  )
}
