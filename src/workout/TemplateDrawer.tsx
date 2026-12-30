import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import type { Template } from '@/db/types'
import { intlLocale, t } from '@/i18n/translate'
import { templateDisplayName } from '@/templates/template-display-name'
import { loadStartTemplates } from './start-choices'
import { TemplateStartRow } from './StartRows'

/** With this many templates or more, the drawer gets a search field. */
const SEARCH_FROM_COUNT = 8
export const DRAWER_LINK_CLASS = 'flex min-h-11 items-center justify-center gap-0.5 text-sm font-medium text-primary'
export const DRAWER_CLASS = 'min-h-[50dvh]'

interface TemplateDrawerProps {
  popularTemplateIds?: ReadonlySet<string>
  onStart: (templateId: string) => void
  onClose: () => void
}

interface TemplateSectionProps extends Pick<TemplateDrawerProps, 'popularTemplateIds' | 'onStart'> {
  title: string
  templates: Template[]
  hasHeading: boolean
}

function TemplateSection({ title, templates, hasHeading, popularTemplateIds, onStart }: TemplateSectionProps) {
  if (templates.length === 0) return null
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      {hasHeading && <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>}
      <ul className="flex flex-col gap-2">
        {templates.map((template) => (
          <li key={template.id}>
            <TemplateStartRow template={template} isPopular={popularTemplateIds?.has(template.id) ?? false} onStart={onStart} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The "From a template" drawer: every template, your own first. A tap starts the workout. */
export function TemplateDrawer({ popularTemplateIds, onStart, onClose }: TemplateDrawerProps) {
  const templates = useLiveQuery(() => loadStartTemplates(db), [])
  const [query, setQuery] = useState('')
  if (!templates) return null
  const total = templates.own.length + templates.builtIn.length
  const needle = query.trim().toLocaleLowerCase(intlLocale())
  const matches = (template: Template) => templateDisplayName(template).toLocaleLowerCase(intlLocale()).includes(needle)
  const own = templates.own.filter(matches)
  const builtIn = templates.builtIn.filter(matches)
  const hasHeadings = templates.own.length > 0 && templates.builtIn.length > 0

  return (
    <BottomSheet title={t('workout.start.templatesTitle')} onClose={onClose} className={DRAWER_CLASS}>
      {total >= SEARCH_FROM_COUNT && (
        <input
          type="search"
          aria-label={t('workout.start.searchTemplates')}
          placeholder={t('workout.start.searchTemplates')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-h-11 shrink-0 rounded-lg border border-border bg-card px-3 text-base"
        />
      )}
      {total === 0 && <p className="py-6 text-center text-muted-foreground">{t('workout.start.noTemplates')}</p>}
      {total > 0 && own.length + builtIn.length === 0 && <p className="py-6 text-center text-muted-foreground">{t('workout.start.noTemplateMatch', { query: query.trim() })}</p>}
      <TemplateSection title={t('workout.start.ownTemplates')} templates={own} hasHeading={hasHeadings} popularTemplateIds={popularTemplateIds} onStart={onStart} />
      <TemplateSection title={t('workout.start.builtInTemplates')} templates={builtIn} hasHeading={hasHeadings} popularTemplateIds={popularTemplateIds} onStart={onStart} />
      <Link to="/templates" onClick={onClose} className={DRAWER_LINK_CLASS}>
        {t('workout.start.manageTemplates')}
        <ChevronRight aria-hidden="true" className="size-4" />
      </Link>
    </BottomSheet>
  )
}
