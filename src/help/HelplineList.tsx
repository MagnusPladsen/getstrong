import { INTERNATIONAL_HELPLINE, NORWAY_HELPLINES, type Helpline } from './help-content'

function HelplineItem({ helpline }: { helpline: Helpline }) {
  return (
    <li className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3">
      <span className="font-medium">{helpline.name}</span>
      <span className="text-sm text-muted-foreground">{helpline.detail}</span>
      <span className="flex flex-wrap gap-x-4">
        {helpline.phone && (
          <a href={`tel:${helpline.phone.replaceAll(' ', '')}`} className="flex min-h-11 items-center font-semibold text-primary">
            Call {helpline.phone}
          </a>
        )}
        <a
          href={helpline.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${helpline.name} website`}
          className="flex min-h-11 items-center underline"
        >
          Website
        </a>
      </span>
    </li>
  )
}

function HelplineGroups() {
  return (
    <>
      <h3 className="text-sm font-medium text-muted-foreground">Norway</h3>
      <ul className="flex flex-col gap-2">
        {NORWAY_HELPLINES.map((helpline) => (
          <HelplineItem key={helpline.name} helpline={helpline} />
        ))}
      </ul>
      <h3 className="text-sm font-medium text-muted-foreground">Other countries</h3>
      <ul className="flex flex-col gap-2">
        <HelplineItem helpline={INTERNATIONAL_HELPLINE} />
      </ul>
    </>
  )
}

/** Crisis lines; collapsed behind one row where they are a fallback rather than the point of the page. */
export function HelplineList({ isCollapsed = false }: { isCollapsed?: boolean }) {
  if (isCollapsed) {
    return (
      <details aria-label="Get help now" className="group flex flex-col rounded-xl border border-border">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 font-medium [&::-webkit-details-marker]:hidden">
          Need urgent help?
          <span aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-90">›</span>
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <HelplineGroups />
        </div>
      </details>
    )
  }
  return (
    <section aria-label="Get help now" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Get help now</h2>
      <HelplineGroups />
    </section>
  )
}
