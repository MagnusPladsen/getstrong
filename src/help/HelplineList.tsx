import { internationalHelpline, norwayHelplines, type Helpline } from './help-content-meta'
import { t } from '@/i18n/translate'

function HelplineItem({ helpline }: { helpline: Helpline }) {
  return (
    <li className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3">
      <span className="font-medium">{helpline.name}</span>
      <span className="text-sm text-muted-foreground">{helpline.detail}</span>
      <span className="flex flex-wrap gap-x-4">
        {helpline.phone && (
          <a href={`tel:${helpline.phone.replaceAll(' ', '')}`} className="flex min-h-11 items-center font-semibold text-primary">
            {t('help.helplines.call', { phone: helpline.phone })}
          </a>
        )}
        <a
          href={helpline.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('help.helplines.websiteLabel', { name: helpline.name })}
          className="flex min-h-11 items-center underline"
        >
          {t('help.helplines.website')}
        </a>
      </span>
    </li>
  )
}

function HelplineGroups() {
  return (
    <>
      <h3 className="text-sm font-medium text-muted-foreground">{t('help.helplines.norway')}</h3>
      <ul className="flex flex-col gap-2">
        {norwayHelplines().map((helpline) => (
          <HelplineItem key={helpline.name} helpline={helpline} />
        ))}
      </ul>
      <h3 className="text-sm font-medium text-muted-foreground">{t('help.helplines.otherCountries')}</h3>
      <ul className="flex flex-col gap-2">
        <HelplineItem helpline={internationalHelpline()} />
      </ul>
    </>
  )
}

/** Crisis lines; collapsed behind one row where they are a fallback rather than the point of the page. */
export function HelplineList({ isCollapsed = false }: { isCollapsed?: boolean }) {
  if (isCollapsed) {
    return (
      <details aria-label={t('help.helplines.title')} className="group flex flex-col rounded-xl border border-border">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 font-medium [&::-webkit-details-marker]:hidden">
          {t('help.helplines.urgent')}
          <span aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-90">›</span>
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <HelplineGroups />
        </div>
      </details>
    )
  }
  return (
    <section aria-label={t('help.helplines.title')} className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{t('help.helplines.title')}</h2>
      <HelplineGroups />
    </section>
  )
}
