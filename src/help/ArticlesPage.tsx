import { BackButton } from '@/components/BackButton'
import { ArticleLink } from './ArticleLink'
import { ARTICLE_CATEGORIES, articlesInCategory } from './help-content'

/** Every article, grouped: training, mindset, health and support. */
export default function ArticlesPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/" label="Back" />
      <h1 className="text-2xl font-bold">Articles</h1>
      {ARTICLE_CATEGORIES.map((category) => (
        <section key={category.id} aria-label={category.title} className="flex flex-col">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{category.title}</h2>
          <ul className="flex flex-col">
            {articlesInCategory(category.id).map((article) => (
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
