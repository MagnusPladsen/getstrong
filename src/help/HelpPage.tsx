import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { HELP_ARTICLES } from './help-content'
import { HelplineList } from './HelplineList'
import { BackButton } from '@/components/BackButton'

export default function HelpPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/profile" label="Profile" />
      <h1 className="text-2xl font-bold">Help</h1>
      <ul className="flex flex-col">
        {HELP_ARTICLES.map((article) => (
          <li key={article.slug}>
            <Link
              to={`/help/${article.slug}`}
              className="flex min-h-14 items-center justify-between gap-3 border-b border-border py-3"
            >
              <span className="flex flex-col">
                <span className="font-medium">{article.title}</span>
                <span className="text-sm text-muted-foreground">{article.summary}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
      <HelplineList />
    </main>
  )
}
