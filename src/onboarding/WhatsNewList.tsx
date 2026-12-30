import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { WhatsNewRelease } from '@/home/whats-new'
import { intlLocale, t } from '@/i18n/translate'

/** "29 December 2026" in the app's language. The date is a calendar day, so it is read as UTC and never shifts. */
function formatReleaseDate(since: string): string {
  const date = new Date(`${since}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return since
  return new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)
}

interface WhatsNewListProps {
  releases: readonly WhatsNewRelease[]
  /** Called when a line is tapped, before the app moves to the place the line is about. */
  onSelect?: () => void
}

/** Releases newest first, each a date and its lines. A line leads to the screen it describes. */
export function WhatsNewList({ releases, onSelect }: WhatsNewListProps) {
  return (
    <div className="flex flex-col gap-4">
      {releases.map((release) => (
        <section key={release.since} aria-label={formatReleaseDate(release.since)} className="flex flex-col gap-1.5">
          <h3 className="text-sm font-semibold text-muted-foreground">
            <time dateTime={release.since}>{formatReleaseDate(release.since)}</time>
          </h3>
          <ul className="flex flex-col rounded-2xl bg-card px-3 [&>li:last-child>a]:border-b-0">
            {release.items.map((item) => (
              <li key={item.id}>
                <Link to={item.to} onClick={onSelect} className="flex min-h-12 items-center gap-3 border-b border-border py-2.5 text-[15px] leading-snug">
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary" />
                  <span className="flex-1">{t(item.textKey)}</span>
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
