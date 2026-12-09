import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Template } from '@/db/types'
import { createTemplate, listTemplates } from './template-repo'
import { BackButton } from '@/components/BackButton'

function TemplateList({ title, templates, emptyText }: { title: string; templates?: Template[]; emptyText?: string }) {
  if (!templates || (templates.length === 0 && !emptyText)) return null
  return (
    <section aria-label={title} className="flex flex-col">
      <h2 className="pt-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      {templates.length === 0 && <p className="py-3 text-sm text-muted-foreground">{emptyText}</p>}
      <ul className="flex flex-col">
        {templates.map((template) => (
          <li key={template.id}>
            <Link to={`/templates/${template.id}`} className="flex min-h-14 flex-col justify-center border-b border-border py-2">
              <span className="font-medium">{template.name}</span>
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

  async function handleCreate() {
    const template = await createTemplate(db, 'New template')
    navigate(`/templates/${template.id}`)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <BackButton fallback="/profile" label="Profile" />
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
      <TemplateList title="Your templates" templates={templates?.filter((template) => !template.isDefault)} emptyText="Templates you create or save from a workout show here." />
      <TemplateList title="Built-in" templates={templates?.filter((template) => template.isDefault)} />
    </main>
  )
}
