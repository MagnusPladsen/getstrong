import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Play } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PopularBadge } from '@/community/PopularBadge'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import type { Template } from '@/db/types'
import { intlLocale, t } from '@/i18n/translate'
import { templateDisplayName } from '@/templates/template-display-name'
import { loadStartTemplates } from './start-choices'

/** With this many templates or more, the drawer gets a search field. */
const SEARCH_FROM_COUNT = 8
export const DRAWER_ROW_CLASS = 'flex min-h-14 w-full items-center gap-3 rounded-xl border border-border bg-card py-2 pl-4 pr-3 text-left active:bg-secondary'
export const DRAWER_ROW_ICON_CLASS = 'flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary'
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
        {templates.map((template) => {
          const name = templateDisplayName(template)
          return (
            <li key={template.id}>
              <button type="button" aria-label={t('workout.start.startNamed', { name })} onClick={() => onStart(template.id)} className={DRAWER_ROW_CLASS}>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex flex-wrap items-center gap-x-2 font-medium leading-snug">
                    {name}
                    {popularTemplateIds?.has(template.id) && <PopularBadge />}
                  </span>
                  <span className="text-sm text-muted-foreground">{t('templates.exerciseCount', { count: template.exercises.length })}</span>
                </span>
                <span aria-hidden="true" className={DRAWER_ROW_ICON_CLASS}>
                  <Play className="size-4 translate-x-px fill-current" />
                </span>
              </button>
            </li>
          )
        })}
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
