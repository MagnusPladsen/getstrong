import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { ArticleLink } from './ArticleLink'
import { articlesInCategory } from './help-content'
import { HelplineList } from './HelplineList'
import { BackButton } from '@/components/BackButton'
import { CONTACT_EMAIL } from '@/lib/contact'

export default function HelpPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/profile" label="Profile" />
      <h1 className="text-2xl font-bold">Help & articles</h1>
      <Link to="/articles" className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-card p-4">
        <span className="flex flex-col">
          <span className="font-medium">Articles</span>
          <span className="text-sm text-muted-foreground">Training tips, mindset and health, backed by research</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
      <ul aria-label="Support" className="flex flex-col">
        {articlesInCategory('support').map((article) => (
          <li key={article.slug}>
            <ArticleLink article={article} />
          </li>
        ))}
      </ul>
      <Link to="/feedback" className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-card p-4">
        <span className="flex flex-col">
          <span className="font-medium">Didn’t find your answer?</span>
          <span className="text-sm text-muted-foreground">Report a bug or ask for a feature, or email {CONTACT_EMAIL}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
      <HelplineList isCollapsed />
    </main>
  )
}
