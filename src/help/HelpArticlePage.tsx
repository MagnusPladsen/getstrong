import { Link, useParams } from 'react-router'
import { findHelpArticle } from './help-content'
import { HelplineList } from './HelplineList'
import { BackButton } from '@/components/BackButton'

const MEDICAL_DISCLAIMER =
  'This page is general information, not medical advice. If you are struggling, talk to a doctor or contact one of the helplines below.'

export default function HelpArticlePage() {
  const { slug = '' } = useParams()
  const article = findHelpArticle(slug)

  if (!article) {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
        <h1 className="text-2xl font-bold">Page not found</h1>
        <Link to="/help" className="flex min-h-11 items-center underline">
          Back to help
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 p-4">
      <BackButton fallback="/help" label="Help" />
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
    </main>
  )
}
