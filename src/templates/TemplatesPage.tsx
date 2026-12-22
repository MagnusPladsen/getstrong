import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Template } from '@/db/types'
import { t } from '@/i18n/translate'
import { createTemplate, listTemplates, newTemplateName } from './template-repo'
import { templateDisplayName } from './template-display-name'
import { WorkoutHeader } from '@/workout/WorkoutTabs'
import { popularTemplateIds } from '@/community/community-stats'
import { PopularBadge } from '@/community/PopularBadge'
import { useCommunityStats } from '@/community/use-community-stats'
import { ArticleTeaser } from '@/help/ArticleTeaser'

interface TemplateListProps {
  title: string
  templates?: Template[]
  emptyText?: string
  popularIds: ReadonlySet<string>
}

function TemplateList({ title, templates, emptyText, popularIds }: TemplateListProps) {
  if (!templates || (templates.length === 0 && !emptyText)) return null
  return (
    <section aria-label={title} className="flex flex-col">
      <h2 className="pt-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      {templates.length === 0 && <p className="py-3 text-sm text-muted-foreground">{emptyText}</p>}
      <ul className="flex flex-col">
        {templates.map((template) => (
          <li key={template.id}>
            <Link to={`/templates/${template.id}`} className="flex min-h-16 items-center justify-between gap-3 border-b border-border py-3">
              <span className="flex min-w-0 flex-col">
                <span className="flex items-center gap-2 font-medium">
                  {templateDisplayName(template)}
                  {popularIds.has(template.id) && <PopularBadge />}
                </span>
                <span className="text-sm text-muted-foreground">
                  {t('templates.exerciseCount', { count: template.exercises.length })}
                </span>
              </span>
              <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function TemplatesPage() {
  const navigate = useNavigate()
  const templates = useLiveQuery(() => listTemplates(db), [])
  const community = useCommunityStats()
  const popularIds = popularTemplateIds(community ?? null)
  const templateRanks = new Map((community?.templates ?? []).map((item) => [item.id, item.rank]))
  const builtIn = templates
    ?.filter((template) => template.isDefault)
    .sort((first, second) => (templateRanks.get(first.id) ?? Infinity) - (templateRanks.get(second.id) ?? Infinity))

  async function handleCreate() {
    const template = await createTemplate(db, newTemplateName())
    navigate(`/templates/${template.id}`)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <WorkoutHeader />
      <button
        type="button"
        onClick={handleCreate}
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-primary font-semibold text-primary"
      >
        <Plus aria-hidden="true" className="size-4" />
        {t('templates.page.newTemplate')}
      </button>
      <TemplateList
        title={t('templates.page.yours')}
        templates={templates?.filter((template) => !template.isDefault)}
        emptyText={t('templates.page.yoursEmpty')}
        popularIds={popularIds}
      />
      <TemplateList title={templateRanks.size > 0 ? t('templates.page.builtInPopular') : t('templates.page.builtIn')} templates={builtIn} popularIds={popularIds} />
      <ArticleTeaser slug="weekly-plan" />
    </main>
  )
}
