import { useLiveQuery } from 'dexie-react-hooks'
import { Archive, Copy, MoreHorizontal, Pencil, Play, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ActionSheet } from '@/components/ActionSheet'
import { BackButton } from '@/components/BackButton'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { db, newId } from '@/db/db'
import type { Exercise, Template } from '@/db/types'
import { MuscleSummarySection } from '@/finish/MuscleSummarySection'
import { SortableList } from '@/gestures/SortableList'
import { t } from '@/i18n/translate'
import { showToast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { countPlannedMuscleSets } from '@/progress/weekly-muscle-sets'
import ExercisePicker from '@/session/ExercisePicker'
import { defaultSetPlan } from '@/session/prefill'
import { labelSupersets, leaveEntrySuperset, linkEntryWithNext } from '@/session/superset'
import { useStartWorkout } from '@/session/use-start-workout'
import { useWorkoutStatus } from '@/session/use-workout-status'
import { WARMUP_SECONDS } from '@/workout/guided/warmup'
import { templateDisplayName } from './template-display-name'
import { TemplateEntryCard } from './TemplateEntryCard'
import { archiveWithUndo } from './archive-with-undo'
import { isHomeTemplate, startsWithWarmup, suggestTemplateWarmup } from './template-warmup'
import { discardUntouchedTemplate, duplicateTemplate, newTemplateName, updateTemplate, withTargetReps } from './template-repo'
import { useTemplateRows, type TemplateEntry, type TemplateRow, type TemplateRows } from './use-template-rows'

/** Lets a swiped card finish sliding out before it leaves the list. */
const SWIPE_AWAY_MS = 200

interface KnownExercises {
  byId: Map<string, Exercise>
  /** False until the first lookup is back, so rows don't flash "Unknown exercise" while loading. */
  isLoaded: boolean
  /** Keeps an exercise known whatever the lookup holds: one just picked, or one that Undo may bring back. */
  remember: (exercise: Exercise) => void
}

/** The exercises a template uses, by id. */
function useKnownExercises(entries: TemplateEntry[]): KnownExercises {
  const ids = [...new Set(entries.map((entry) => entry.exerciseId))].sort().join(',')
  const loaded = useLiveQuery(() => db.exercises.bulkGet(ids ? ids.split(',') : []), [ids])
  const [remembered, setRemembered] = useState<Exercise[]>([])
  const found = (loaded ?? []).flatMap((exercise) => (exercise ? [exercise] : []))
  return {
    byId: new Map([...remembered, ...found].map((exercise) => [exercise.id, exercise])),
    isLoaded: loaded !== undefined,
    remember: (exercise) => setRemembered((current) => [...current.filter((other) => other.id !== exercise.id), exercise]),
  }
}

interface NameFieldProps {
  template: Template
}

function NameField({ template }: NameFieldProps) {
  const shownName = templateDisplayName(template)
  const [name, setName] = useState(shownName)
  // A template that still has its placeholder name asks for a real one first: typing replaces the placeholder.
  const isNew = !template.isDefault && template.name === newTemplateName() && template.exercises.length === 0

  async function saveName() {
    const trimmed = name.trim()
    if (trimmed === shownName) return
    if (!trimmed) return setName(shownName)
    await updateTemplate(db, template.id, { name: trimmed })
    showToast(t('templates.editor.nameSaved'))
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('templates.editor.nameLabel')}</span>
        <span className="relative flex">
          <input
            value={name}
            autoFocus={isNew}
            onFocus={(event) => isNew && event.currentTarget.select()}
            enterKeyHint="done"
            onChange={(event) => setName(event.target.value)}
            onBlur={() => void saveName()}
            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
            className="min-h-12 w-full min-w-0 rounded-xl border border-border bg-card pl-3 pr-11 text-xl font-bold"
          />
          <Pencil aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        </span>
      </label>
      <p className="text-sm text-muted-foreground">{t('templates.editor.autosave')}</p>
    </div>
  )
}

interface StartSectionProps {
  templateId: string
}

function StartSection({ templateId }: StartSectionProps) {
  const navigate = useNavigate()
  const { requestStart, dialog } = useStartWorkout(() => void navigate('/workout'))
  const isWorkoutRunning = !!useWorkoutStatus()
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={isWorkoutRunning}
        onClick={() => requestStart(templateId)}
        className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-bold text-primary-foreground disabled:opacity-40"
      >
        <Play aria-hidden="true" className="size-5" />
        {t('templates.sheet.start')}
      </button>
      {isWorkoutRunning && <p className="text-center text-sm text-muted-foreground">{t('templates.editor.startBlocked')}</p>}
      {dialog}
    </div>
  )
}

interface EntryListProps {
  list: TemplateRows
  exercises: KnownExercises
}

function EntryList({ list, exercises }: EntryListProps) {
  const { rows } = list
  const supersetLabels = labelSupersets(rows.map((row) => row.entry))
  const nameOf = (row: TemplateRow) =>
    exercises.byId.get(row.entry.exerciseId)?.name ?? (exercises.isLoaded ? t('templates.editor.unknownExercise') : '')
  const patchEntry = (index: number, patch: Partial<TemplateEntry>) =>
    list.updateEntries((entries) => entries.map((entry, at) => (at === index ? { ...entry, ...patch } : entry)))

  function removeRow(row: TemplateRow) {
    const removed = list.remove(row.key)
    if (!removed) return
    const exercise = exercises.byId.get(row.entry.exerciseId)
    if (exercise) exercises.remember(exercise)
    showToast({
      message: t('templates.editor.removed', { name: nameOf(row) }),
      action: { label: t('common.undo'), onSelect: () => list.restore(removed) },
    })
  }

  return (
    <SortableList
      items={rows}
      getKey={(row) => row.key}
      getLabel={(row) => t('templates.editor.reorder', { name: nameOf(row) })}
      announceMove={(row, position, total) => t('templates.editor.moved', { name: nameOf(row), position, total })}
      onReorder={list.move}
      ariaLabel={t('templates.sheet.exercises')}
      className="gap-2"
      itemClassName="rounded-2xl"
      renderItem={(row, handle, index) => {
        const next = rows[index + 1]
        const isLinkedToNext = next ? row.entry.supersetId !== undefined && row.entry.supersetId === next.entry.supersetId : undefined
        return (
          <TemplateEntryCard
            entry={row.entry}
            name={nameOf(row)}
            muscles={exercises.byId.get(row.entry.exerciseId)?.primaryMuscles}
            exercise={exercises.byId.get(row.entry.exerciseId)}
            handle={handle}
            supersetLabel={supersetLabels[index]}
            isLinkedToNext={isLinkedToNext}
            onSetsChange={(sets) => patchEntry(index, { sets })}
            onWarmupChange={(isOn) => patchEntry(index, { warmupSets: isOn ? 1 : 0 })}
            onTargetRepsChange={(reps, repsTo) =>
              list.updateEntries((entries) => entries.map((entry, at) => (at === index ? withTargetReps(entry, reps, repsTo) : entry)))
            }
            onToggleSuperset={() =>
              list.updateEntries((entries) => (isLinkedToNext ? leaveEntrySuperset(entries, index + 1) : linkEntryWithNext(entries, index, newId)))
            }
            onRemove={() => removeRow(row)}
            onSwipedAway={() => void setTimeout(() => removeRow(row), SWIPE_AWAY_MS)}
          />
        )
      }}
    />
  )
}

interface WarmupSuggestionProps {
  isHome: boolean
  onAdd: () => void
}

/** A quiet line above the list of a template that does not start with a warm-up. One tap adds one first. */
function WarmupSuggestion({ isHome, onAdd }: WarmupSuggestionProps) {
  return (
    <div data-warmup-suggestion className="flex flex-wrap items-center justify-end gap-x-3 rounded-xl bg-secondary/50 py-1 pl-3 pr-1">
      {/* On a narrow phone the button drops under the words instead of squeezing them into a thin column. */}
      <p className="min-w-44 flex-1 py-1 text-sm text-muted-foreground">
        {isHome ? t('templates.editor.addWarmupHintHome') : t('templates.editor.addWarmupHint', { minutes: WARMUP_SECONDS / 60 })}
      </p>
      <button type="button" onClick={onAdd} className="flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-semibold text-primary active:bg-secondary">
        <Plus aria-hidden="true" className="size-4" />
        {t('templates.editor.addWarmup')}
      </button>
    </div>
  )
}

interface EditorProps {
  template: Template
}

function TemplateEditor({ template }: EditorProps) {
  const navigate = useNavigate()
  const shownName = templateDisplayName(template)
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const list = useTemplateRows(template)
  const entries = list.rows.map((row) => row.entry)
  const exercises = useKnownExercises(entries)
  const hasExercises = entries.length > 0
  const known = entries.flatMap((entry) => exercises.byId.get(entry.exerciseId) ?? [])
  // Only once the exercises are known: the line must not flash on a template that starts with a jog.
  const lacksWarmup = hasExercises && exercises.isLoaded && known.length > 0 && !startsWithWarmup(exercises.byId.get(entries[0].exerciseId))

  async function addWarmup() {
    const warmup = await suggestTemplateWarmup(db, known)
    if (!warmup) return
    const row = { key: newId(), entry: warmup.entry }
    exercises.remember(warmup.exercise)
    list.restore({ row, index: 0, supersetPartnerKeys: [] })
    showToast({ message: t('templates.editor.warmupAdded'), action: { label: t('common.undo'), onSelect: () => void list.remove(row.key) } })
  }

  function addExercise(exercise: Exercise) {
    exercises.remember(exercise)
    list.append({ exerciseId: exercise.id, ...defaultSetPlan(exercise.setType) })
    setIsPickerOpen(false)
    showToast(t('templates.editor.added', { name: exercise.name }))
  }

  async function duplicate() {
    const copy = await duplicateTemplate(db, template.id)
    await navigate(`/templates/${copy.id}`)
    showToast(t('templates.editor.copiedAs', { name: copy.name }))
  }

  async function archive() {
    await navigate('/templates', { replace: true })
    await archiveWithUndo(template)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 p-4">
      <div className="flex items-center justify-between">
        <BackButton fallback="/templates" label={t('templates.editor.back')} />
        <button
          type="button"
          aria-label={t('templates.editor.options')}
          aria-haspopup="dialog"
          onClick={() => setIsMenuOpen(true)}
          className="-mr-2 flex size-11 items-center justify-center rounded-full text-muted-foreground active:bg-secondary"
        >
          <MoreHorizontal aria-hidden="true" className="size-6" />
        </button>
      </div>
      <NameField template={template} />
      {hasExercises && <StartSection templateId={template.id} />}
      <section aria-label={t('templates.sheet.exercises')} className="flex flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-lg font-semibold">{hasExercises ? t('templates.exerciseCount', { count: entries.length }) : t('templates.sheet.exercises')}</h2>
          <p className="text-sm text-muted-foreground">{hasExercises ? t('templates.editor.gestureHint') : t('templates.editor.empty')}</p>
        </div>
        {lacksWarmup && <WarmupSuggestion isHome={isHomeTemplate(known)} onAdd={() => void addWarmup()} />}
        <EntryList list={list} exercises={exercises} />
        <button
          type="button"
          onClick={() => setIsPickerOpen(true)}
          className={cn(
            'flex min-h-12 items-center justify-center gap-2 rounded-xl font-semibold',
            hasExercises ? 'border border-dashed border-primary text-primary' : 'bg-primary text-primary-foreground',
          )}
        >
          <Plus aria-hidden="true" className="size-5" />
          {t('templates.editor.addExercise')}
        </button>
      </section>
      <MuscleSummarySection counts={countPlannedMuscleSets(entries, exercises.byId)} />
      {isPickerOpen && (
        <ExercisePicker
          suggest={{ kind: 'template', exerciseIds: entries.map((entry) => entry.exerciseId), name: shownName, templateId: template.id }}
          onPick={addExercise}
          onClose={() => setIsPickerOpen(false)}
        />
      )}
      {isMenuOpen && (
        <ActionSheet
          title={shownName}
          onClose={() => setIsMenuOpen(false)}
          groups={[
            [{ label: t('templates.editor.duplicate'), icon: <Copy />, onSelect: () => void duplicate() }],
            [{ label: t('templates.editor.archive'), icon: <Archive />, onSelect: () => void archive() }],
          ]}
        />
      )}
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
    return <NotFoundMessage title={t('templates.editor.notFound')} backTo="/templates" backLabel={t('templates.editor.backToTemplates')} />
  }
  return <TemplateEditor key={template.id} template={template} />
}
