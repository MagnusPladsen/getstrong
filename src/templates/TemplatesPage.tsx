import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, ChevronRight, Play, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { db } from '@/db/db'
import type { Template } from '@/db/types'
import { t } from '@/i18n/translate'
import { archiveWithUndo } from './archive-with-undo'
import { createTemplate, listArchivedTemplates, listTemplates, newTemplateName, unarchiveTemplate } from './template-repo'
import { templateDisplayName } from './template-display-name'
import { WorkoutTabPage } from '@/workout/WorkoutTabs'
import { keepLeftSwipes } from '@/workout/use-workout-tab-swipe'
import { popularTemplateIds } from '@/community/community-stats'
import { PopularBadge } from '@/community/PopularBadge'
import { useCommunityStats } from '@/community/use-community-stats'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { ArticleTeaser } from '@/help/ArticleTeaser'
import { showToast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { useStartWorkout } from '@/session/use-start-workout'
import { useWorkoutStatus } from '@/session/use-workout-status'

const PREVIEWED_EXERCISES = 3

async function loadTemplatesPage() {
  const [templates, archived] = await Promise.all([listTemplates(db), listArchivedTemplates(db)])
  const exerciseIds = [...new Set(templates.flatMap((template) => template.exercises.slice(0, PREVIEWED_EXERCISES).map((entry) => entry.exerciseId)))]
  const exercises = await db.exercises.bulkGet(exerciseIds)
  const exerciseNames = new Map(exercises.flatMap((exercise) => (exercise ? [[exercise.id, exercise.name] as const] : [])))
  return { templates, archived, exerciseNames }
}

/** "5 exercises · Bench press, Squat, Row" so a template is easy to recognise in the list. */
function describeTemplate(template: Template, exerciseNames: Map<string, string>): string {
  const names = template.exercises.slice(0, PREVIEWED_EXERCISES).flatMap((entry) => exerciseNames.get(entry.exerciseId) ?? [])
  return [t('templates.exerciseCount', { count: template.exercises.length }), names.join(', ')].filter(Boolean).join(' · ')
}

interface TemplateRowProps {
  template: Template
  description: string
  isPopular: boolean
  /** Left out while a workout is running, when nothing new can start. */
  onStart?: (templateId: string) => void
}

function TemplateRow({ template, description, isPopular, onStart }: TemplateRowProps) {
  const name = templateDisplayName(template)
  return (
    <SwipeToDelete as="li" onDelete={() => archiveWithUndo(template)} label={t('templates.page.archive')} className="rounded-2xl border border-border bg-card">
      <div className="flex items-center">
        <Link to={`/templates/${template.id}`} className="flex min-h-16 min-w-0 flex-1 flex-col justify-center gap-0.5 py-2.5 pl-4 pr-2 active:bg-secondary">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-semibold leading-snug">
            {name}
            {isPopular && <PopularBadge />}
          </span>
          <span className="line-clamp-2 text-sm text-muted-foreground">{description}</span>
        </Link>
        {onStart && (
          <button
            type="button"
            aria-label={t('templates.page.startLabel', { name })}
            onClick={() => onStart(template.id)}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-primary/15 pl-3 pr-3.5 text-sm font-bold text-foreground active:bg-primary/25"
          >
            <Play aria-hidden="true" className="size-4 fill-current text-primary" />
            {t('templates.page.start')}
          </button>
        )}
        <ChevronRight aria-hidden="true" className="mx-1.5 size-5 shrink-0 text-muted-foreground" />
      </div>
    </SwipeToDelete>
  )
}

interface TemplateListProps {
  title: string
  templates: Template[]
  emptyText?: string
  popularIds: ReadonlySet<string>
  exerciseNames: Map<string, string>
  onStart?: (templateId: string) => void
}

function TemplateList({ title, templates, emptyText, popularIds, exerciseNames, onStart }: TemplateListProps) {
  if (templates.length === 0 && !emptyText) return null
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      {templates.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground text-balance">{emptyText}</p>
      )}
      <ul ref={keepLeftSwipes} className="flex flex-col gap-2">
        {templates.map((template) => (
          <TemplateRow
            key={template.id}
            template={template}
            description={describeTemplate(template, exerciseNames)}
            isPopular={popularIds.has(template.id)}
            onStart={onStart}
          />
        ))}
      </ul>
    </section>
  )
}

async function restoreTemplate(template: Template) {
  await unarchiveTemplate(db, template.id)
  showToast(t('templates.page.restored', { name: templateDisplayName(template) }))
}

function ArchivedTemplates({ templates }: { templates: Template[] }) {
  const [isOpen, setIsOpen] = useState(false)
  if (templates.length === 0) return null
  return (
    <section aria-label={t('templates.page.archivedTitle')} className="flex flex-col">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-11 items-center justify-between gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground"
      >
        <span>
          {t('templates.page.archivedTitle')} ({templates.length})
        </span>
        <ChevronDown aria-hidden="true" className={cn('size-5 transition-transform duration-150', isOpen && 'rotate-180')} />
      </button>
      {isOpen && (
        <ul className="flex flex-col">
          {templates.map((template) => (
            <li key={template.id} className="flex min-h-14 items-center justify-between gap-3 border-b border-border py-1 last:border-b-0">
              <span className="min-w-0 text-muted-foreground [overflow-wrap:anywhere]">{templateDisplayName(template)}</span>
              <button
                type="button"
                aria-label={t('templates.page.restoreLabel', { name: templateDisplayName(template) })}
                onClick={() => void restoreTemplate(template)}
                className="min-h-11 shrink-0 rounded-full border border-border px-4 text-sm font-semibold active:bg-secondary"
              >
                {t('templates.page.restore')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function TemplatesPage() {
  const navigate = useNavigate()
  const page = useLiveQuery(loadTemplatesPage, [])
  const community = useCommunityStats()
  const workoutStatus = useWorkoutStatus()
  const { openTemplate, dialog } = useStartWorkout(() => void navigate('/workout'))
  const popularIds = popularTemplateIds(community ?? null)
  const templateRanks = new Map((community?.templates ?? []).map((item) => [item.id, item.rank]))
  const builtIn = page?.templates
    .filter((template) => template.isDefault)
    .sort((first, second) => (templateRanks.get(first.id) ?? Infinity) - (templateRanks.get(second.id) ?? Infinity))
  const isWorkoutRunning = !!workoutStatus
  const onStart = isWorkoutRunning ? undefined : openTemplate

  async function handleCreate() {
    const template = await createTemplate(db, newTemplateName())
    navigate(`/templates/${template.id}`)
  }

  return (
    <WorkoutTabPage overlays={dialog}>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={handleCreate}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-primary font-semibold text-primary"
        >
          <Plus aria-hidden="true" className="size-4" />
          {t('templates.page.newTemplate')}
        </button>
        <p className="text-center text-sm text-muted-foreground">{isWorkoutRunning ? t('templates.page.workoutRunning') : t('templates.page.hint')}</p>
      </div>
      {page && (
        <>
          <TemplateList
            title={t('templates.page.yours')}
            templates={page.templates.filter((template) => !template.isDefault)}
            emptyText={t('templates.page.yoursEmpty')}
            popularIds={popularIds}
            exerciseNames={page.exerciseNames}
            onStart={onStart}
          />
          <TemplateList
            title={templateRanks.size > 0 ? t('templates.page.builtInPopular') : t('templates.page.builtIn')}
            templates={builtIn ?? []}
            popularIds={popularIds}
            exerciseNames={page.exerciseNames}
            onStart={onStart}
          />
          <ArchivedTemplates templates={page.archived} />
        </>
      )}
      <ArticleTeaser slug="weekly-plan" />
    </WorkoutTabPage>
  )
}
