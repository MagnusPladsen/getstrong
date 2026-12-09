import { useLiveQuery } from 'dexie-react-hooks'
import { confirmAction } from '@/lib/confirm-action'
import { ArrowDown, ArrowUp, Link2, Minus, Plus, Trash2, Unlink } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { db, newId } from '@/db/db'
import type { Exercise, Muscle, Template } from '@/db/types'
import { MuscleSummarySection } from '@/finish/MuscleSummarySection'
import { countPlannedMuscleSets } from '@/progress/weekly-muscle-sets'
import ExercisePicker from '@/session/ExercisePicker'
import { defaultSetPlan } from '@/session/prefill'
import { dropLoneSupersets, labelSupersets, leaveEntrySuperset, linkEntryWithNext } from '@/session/superset'
import {
  archiveTemplate,
  changeTemplateExercises,
  discardUntouchedTemplate,
  duplicateTemplate,
  MAX_TEMPLATE_SETS,
  MIN_TEMPLATE_SETS,
  updateTemplate,
} from './template-repo'
import { BackButton } from '@/components/BackButton'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { cn } from '@/lib/utils'
import { NotFoundMessage } from '@/components/NotFoundMessage'

type TemplateEntry = Template['exercises'][number]

const ICON_BUTTON = 'flex size-11 shrink-0 items-center justify-center rounded-full border border-border disabled:opacity-40'

function moveEntry(entries: TemplateEntry[], index: number, offset: number): TemplateEntry[] {
  const target = index + offset
  if (target < 0 || target >= entries.length) return entries
  const reordered = [...entries]
  ;[reordered[index], reordered[target]] = [reordered[target], reordered[index]]
  return reordered
}

interface EntryRowProps {
  entry: TemplateEntry
  name: string
  muscles?: Muscle[]
  index: number
  count: number
  supersetLabel?: string
  isLinkedToNext: boolean
  onChange: (entries: (current: TemplateEntry[]) => TemplateEntry[]) => void
}

function EntryRow({ entry, name, muscles, index, count, supersetLabel, isLinkedToNext, onChange }: EntryRowProps) {
  const setSets = (sets: number) =>
    onChange((entries) => entries.map((item, at) => (at === index ? { ...item, sets } : item)))
  const setWarmup = (warmupSets: number) =>
    onChange((entries) => entries.map((item, at) => (at === index ? { ...item, warmupSets } : item)))
  return (
    <li className={cn('flex flex-col gap-2 border-b border-border py-3', supersetLabel && 'border-l-4 border-l-primary pl-3')}>
      {supersetLabel && <p className="text-xs font-bold uppercase tracking-wide text-primary">{supersetLabel}</p>}
      <div className="flex items-center gap-1">
        <ExerciseThumb exerciseId={entry.exerciseId} name={name} muscles={muscles} className="mr-2" />
        <span className="flex-1 font-medium">{name}</span>
        <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => onChange((entries) => moveEntry(entries, index, -1))} className={ICON_BUTTON}>
          <ArrowUp aria-hidden="true" />
        </button>
        <button type="button" aria-label="Move down" disabled={index === count - 1} onClick={() => onChange((entries) => moveEntry(entries, index, 1))} className={ICON_BUTTON}>
          <ArrowDown aria-hidden="true" />
        </button>
        <button type="button" aria-label="Remove" onClick={() => void confirmAction({ title: `Remove ${name}?`, message: 'It is removed from this template.', confirmLabel: 'Remove' }).then((isConfirmed) => isConfirmed && onChange((entries) => entries.filter((_, at) => at !== index)))} className={ICON_BUTTON}>
          <Trash2 aria-hidden="true" />
        </button>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Fewer sets" disabled={entry.sets <= MIN_TEMPLATE_SETS} onClick={() => setSets(entry.sets - 1)} className={ICON_BUTTON}>
          <Minus aria-hidden="true" />
        </button>
        <span aria-label="Sets" className="min-w-14 text-center tabular-nums">{entry.sets} {entry.sets === 1 ? 'set' : 'sets'}</span>
        <button type="button" aria-label="More sets" disabled={entry.sets >= MAX_TEMPLATE_SETS} onClick={() => setSets(entry.sets + 1)} className={ICON_BUTTON}>
          <Plus aria-hidden="true" />
        </button>
        <label className="ml-auto flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={(entry.warmupSets ?? 0) > 0}
            onChange={(event) => setWarmup(event.target.checked ? 1 : 0)}
            className="size-5 accent-[var(--gs-accent)]"
          />
          Warm-up first
        </label>
      </div>
      {index < count - 1 && (
        <button
          type="button"
          aria-pressed={isLinkedToNext}
          onClick={() =>
            onChange((entries) => (isLinkedToNext ? leaveEntrySuperset(entries, index + 1) : linkEntryWithNext(entries, index, newId)))
          }
          className="flex min-h-11 items-center gap-2 self-start text-sm font-medium text-primary"
        >
          {isLinkedToNext ? <Unlink aria-hidden="true" className="size-4" /> : <Link2 aria-hidden="true" className="size-4" />}
          {isLinkedToNext ? 'Unlink from next' : 'Superset with next'}
        </button>
      )}
    </li>
  )
}

function useExercisesById(entries: TemplateEntry[] | undefined): Map<string, Exercise> {
  const ids = entries?.map((entry) => entry.exerciseId).join(',')
  const exercises = useLiveQuery(
    () => db.exercises.bulkGet(ids ? ids.split(',') : []),
    [ids],
    [] as (Exercise | undefined)[],
  )
  return new Map(exercises.flatMap((exercise) => (exercise ? [[exercise.id, exercise] as const] : [])))
}

interface EditorProps {
  template: Template
}

function TemplateEditor({ template }: EditorProps) {
  const navigate = useNavigate()
  const [name, setName] = useState(template.name)
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const exercisesById = useExercisesById(template.exercises)
  const supersetLabels = labelSupersets(template.exercises)

  const saveName = () => {
    if (name.trim()) updateTemplate(db, template.id, { name })
    else setName(template.name)
  }
  const saveEntries = (change: (entries: TemplateEntry[]) => TemplateEntry[]) =>
    void changeTemplateExercises(db, template.id, (exercises) => dropLoneSupersets(change(exercises)))
  const addExercise = (exercise: Exercise) => {
    saveEntries((entries) => [...entries, { exerciseId: exercise.id, ...defaultSetPlan(exercise.setType) }])
    setIsPickerOpen(false)
  }
  const duplicate = async () => navigate(`/templates/${(await duplicateTemplate(db, template.id)).id}`)
  const archive = async () => {
    const isConfirmed = await confirmAction({ title: `Archive “${template.name}”?`, message: 'It disappears from your templates. Past workouts keep it.', confirmLabel: 'Archive template' })
    if (!isConfirmed) return
    await archiveTemplate(db, template.id)
    navigate('/templates')
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <BackButton fallback="/templates" label="Templates" />
      <input aria-label="Template name" value={name} onChange={(event) => setName(event.target.value)} onBlur={saveName} className="min-h-11 rounded-lg border border-border bg-card px-3 text-xl font-bold" />
      <ul className="flex flex-col">
        {template.exercises.map((entry, index) => (
          <EntryRow
            key={`${entry.exerciseId}-${index}`}
            entry={entry}
            name={exercisesById.get(entry.exerciseId)?.name ?? 'Unknown exercise'}
            muscles={exercisesById.get(entry.exerciseId)?.primaryMuscles}
            index={index}
            count={template.exercises.length}
            supersetLabel={supersetLabels[index]}
            isLinkedToNext={entry.supersetId !== undefined && entry.supersetId === template.exercises[index + 1]?.supersetId}
            onChange={saveEntries}
          />
        ))}
      </ul>
      <button type="button" onClick={() => setIsPickerOpen(true)} className="min-h-11 rounded-lg bg-primary px-4 font-medium text-primary-foreground">Add exercise</button>
      <MuscleSummarySection counts={countPlannedMuscleSets(template.exercises, exercisesById)} />
      <button type="button" onClick={duplicate} className="min-h-11 rounded-lg border border-border px-4">Duplicate</button>
      <button type="button" onClick={archive} className="min-h-11 rounded-lg border border-border px-4">Archive template</button>
      {isPickerOpen && <ExercisePicker onPick={addExercise} onClose={() => setIsPickerOpen(false)} />}
    </main>
  )
}

/** Editors on screen; a remount right after unmount (StrictMode) must not count as leaving. */
const openEditorIds = new Set<string>()

export default function TemplateEditorPage() {
  const { templateId = '' } = useParams()
  const template = useLiveQuery(async () => (await db.templates.get(templateId)) ?? null, [templateId])

  useEffect(() => {
    openEditorIds.add(templateId)
    return () => {
      openEditorIds.delete(templateId)
      setTimeout(() => {
        if (!openEditorIds.has(templateId)) void discardUntouchedTemplate(db, templateId)
      })
    }
  }, [templateId])

  if (template === undefined) return null
  if (template === null || template.archived) {
    return <NotFoundMessage title="Template not found" backTo="/templates" backLabel="Back to templates" />
  }
  return <TemplateEditor key={template.id} template={template} />
}
