import { Link } from 'react-router'
import { ArticleLink } from '@/help/ArticleLink'
import { pickDailyArticles } from '@/help/daily-articles'

const HOME_ARTICLE_COUNT = 2

/** Home: two articles that change each day, and a way to all of them. */
export function ReadCard({ seed }: { seed: string }) {
  return (
    <section aria-label="Read" className="flex flex-col">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Read</h2>
        <Link to="/articles" className="flex min-h-11 items-center text-sm font-medium text-primary">All articles ›</Link>
      </div>
      <ul className="flex flex-col rounded-2xl bg-card px-4 [&>li:last-child>a]:border-b-0">
        {pickDailyArticles(seed, HOME_ARTICLE_COUNT).map((article) => (
          <li key={article.slug}>
            <ArticleLink article={article} />
          </li>
        ))}
      </ul>
    </section>
  )
}
