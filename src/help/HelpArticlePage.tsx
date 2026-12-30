import { Link, useParams } from 'react-router'
import { ArticleLink } from './ArticleLink'
import { findHelpArticle } from './help-content'
import { categoryTitle, relatedSummaries } from './help-content-meta'
import { HelplineList } from './HelplineList'
import { BackButton } from '@/components/BackButton'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { t } from '@/i18n/translate'

const RELATED_ARTICLE_COUNT = 3

export default function HelpArticlePage() {
  const { slug = '' } = useParams()
  const article = findHelpArticle(slug)

  if (!article) {
    return <NotFoundMessage title={t('help.articles.notFound')} backTo="/articles" backLabel={t('help.articles.allArticles')} />
  }

  const related = relatedSummaries(article, RELATED_ARTICLE_COUNT)

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 p-4">
      <BackButton fallback="/articles" label={t('help.articles.title')} />
      <h1 className="text-2xl font-bold">{article.title}</h1>
      {article.isMentalHealth && (
        <p role="note" className="rounded-xl border border-border bg-card p-3 text-sm">
          {t('help.articles.disclaimer')}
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
        <section aria-label={t('help.articles.sources')} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{t('help.articles.sources')}</h2>
          <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-muted-foreground">
            {article.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="block py-2 underline underline-offset-2">
                  {source.label}
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}
      {article.isMentalHealth && <HelplineList />}
      {related.length > 0 && (
        <section aria-label={t('help.articles.moreArticles')} className="flex flex-col">
          <h2 className="text-lg font-semibold">{t('help.articles.moreIn', { category: categoryTitle(article.category) })}</h2>
          <ul className="flex flex-col">
            {related.map((other) => (
              <li key={other.slug}>
                <ArticleLink article={other} />
              </li>
            ))}
          </ul>
          <Link to="/articles" className="flex min-h-11 items-center text-sm font-medium text-primary">{t('help.articles.allArticlesLink')}</Link>
        </section>
      )}
    </main>
  )
}
