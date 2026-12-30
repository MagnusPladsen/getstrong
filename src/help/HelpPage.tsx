import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { ArticleLink } from './ArticleLink'
import { summariesInCategory } from './help-content-meta'
import { HelplineList } from './HelplineList'
import { BackButton } from '@/components/BackButton'
import { CONTACT_EMAIL } from '@/lib/contact'
import { t } from '@/i18n/translate'

export default function HelpPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/profile" label={t('help.page.backToProfile')} />
      <h1 className="text-2xl font-bold">{t('help.page.title')}</h1>
      <Link to="/articles" className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-card p-4">
        <span className="flex flex-col">
          <span className="font-medium">{t('help.page.articles')}</span>
          <span className="text-sm text-muted-foreground">{t('help.page.articlesHint')}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
      <ul aria-label={t('help.page.support')} className="flex flex-col rounded-xl bg-card px-4 [&>li:last-child>a]:border-b-0">
        {summariesInCategory('support').map((article) => (
          <li key={article.slug}>
            <ArticleLink article={article} />
          </li>
        ))}
      </ul>
      <Link to="/feedback" className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-card p-4">
        <span className="flex flex-col">
          <span className="font-medium">{t('help.page.noAnswer')}</span>
          <span className="text-sm text-muted-foreground">{t('help.page.noAnswerHint', { email: CONTACT_EMAIL })}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
      <HelplineList isCollapsed />
    </main>
  )
}
