import { BackButton } from '@/components/BackButton'
import { ArticleLink } from './ArticleLink'
import { ARTICLE_CATEGORIES, categoryTitle, summariesInCategory } from './help-content-meta'
import { t } from '@/i18n/translate'

/** Every article, grouped: training, mindset, health and support. */
export default function ArticlesPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/" />
      <h1 className="text-2xl font-bold">{t('help.articles.title')}</h1>
      {ARTICLE_CATEGORIES.map((category) => (
        <section key={category} aria-label={categoryTitle(category)} className="flex flex-col">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{categoryTitle(category)}</h2>
          <ul className="flex flex-col">
            {summariesInCategory(category).map((article) => (
              <li key={article.slug}>
                <ArticleLink article={article} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
