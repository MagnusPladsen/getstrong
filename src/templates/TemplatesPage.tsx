import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { db } from '@/db/db'
import { createTemplate, listTemplates } from './template-repo'
import { BackButton } from '@/components/BackButton'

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
      <ul className="flex flex-col">
        {templates?.map((template) => (
          <li key={template.id}>
            <Link
              to={`/templates/${template.id}`}
              className="flex min-h-14 items-center justify-between gap-3 border-b border-border py-2"
            >
              <span className="flex flex-col">
                <span className="font-medium">{template.name}</span>
                <span className="text-sm text-muted-foreground">
                  {template.exercises.length} {template.exercises.length === 1 ? 'exercise' : 'exercises'}
                </span>
              </span>
              {template.isDefault && (
                <span className="rounded-full border border-border px-2 py-0.5 text-xs">Default</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
