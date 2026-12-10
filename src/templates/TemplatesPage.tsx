import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Template } from '@/db/types'
import { createTemplate, listTemplates, NEW_TEMPLATE_NAME } from './template-repo'
import { BackButton } from '@/components/BackButton'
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
            <Link to={`/templates/${template.id}`} className="flex min-h-14 flex-col justify-center border-b border-border py-2">
              <span className="flex items-center gap-2 font-medium">
                {template.name}
                {popularIds.has(template.id) && <PopularBadge />}
              </span>
              <span className="text-sm text-muted-foreground">
                {template.exercises.length} {template.exercises.length === 1 ? 'exercise' : 'exercises'}
              </span>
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
    const template = await createTemplate(db, NEW_TEMPLATE_NAME)
    navigate(`/templates/${template.id}`)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <BackButton fallback="/workout" label="Workout" />
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Templates</h1>
        <button
          type="button"
          onClick={handleCreate}
          className="flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 font-medium text-primary-foreground"
        >
          <Plus aria-hidden="true" className="size-4" />
          New template
        </button>
      </header>
      <TemplateList
        title="Your templates"
        templates={templates?.filter((template) => !template.isDefault)}
        emptyText="Templates you create or save from a workout show here."
        popularIds={popularIds}
      />
      <TemplateList title={templateRanks.size > 0 ? 'Built-in, most popular first' : 'Built-in'} templates={builtIn} popularIds={popularIds} />
      <ArticleTeaser slug="weekly-plan" />
    </main>
  )
}
