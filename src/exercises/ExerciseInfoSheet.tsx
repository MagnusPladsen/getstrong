import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, NotebookPen, Pin, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { getStickyNote } from '@/session/notes-repo'
import { ExerciseHowTo } from './ExerciseHowTo'
import { readHowToContent } from './how-to-content'
import { markHowToSeen } from './how-to-seen'
import { ExerciseThumb } from './ExerciseThumb'
import { ExerciseMuscles } from './MuscleDiagram'
import { formatEquipmentLabel, formatMuscleLabel } from './muscles'

export type ExerciseInfoTab = 'howTo' | 'muscles'

interface ExerciseInfoSheetProps {
  exercise: Exercise
  /** The tab that is open when the sheet appears. */
  initialTab: ExerciseInfoTab
  onClose: () => void
}

/** A fixed height keeps the tab switch under the thumb when the two tabs differ in length. */
const SHEET_CLASS = 'h-[88dvh] gap-0 overflow-hidden px-0 pb-0 lg:h-[min(44rem,88dvh)] lg:pb-0'

const TABS: readonly ExerciseInfoTab[] = ['howTo', 'muscles']
const TAB_LABEL_KEYS = { howTo: 'exercises.info.tabHowTo', muscles: 'exercises.info.tabMuscles' } as const

interface TabSwitchProps {
  idPrefix: string
  selected: ExerciseInfoTab
  onSelect: (tab: ExerciseInfoTab) => void
}

function TabSwitch({ idPrefix, selected, onSelect }: TabSwitchProps) {
  return (
    <div role="tablist" aria-label={t('exercises.info.tabs')} className="grid grid-cols-2 gap-1 rounded-full bg-card p-1">
      {TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${tab}`}
          aria-selected={tab === selected}
          aria-controls={`${idPrefix}-panel`}
          onClick={() => onSelect(tab)}
          className={cn(
            'min-h-11 rounded-full px-2 text-sm font-semibold',
            tab === selected ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
          )}
        >
          {t(TAB_LABEL_KEYS[tab])}
        </button>
      ))}
    </div>
  )
}

function StickyNote({ exerciseId }: { exerciseId: string }) {
  const note = useLiveQuery(() => getStickyNote(db, exerciseId), [exerciseId], '')
  if (note.trim() === '') return null
  return (
    <section aria-label={t('exercises.stickyNote.label')} className="flex items-start gap-2 rounded-xl bg-muted px-3 py-2 text-sm">
      <Pin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
      <p className="min-w-0 flex-1 whitespace-pre-wrap">{note}</p>
    </section>
  )
}

function EmptyNote({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="my-auto flex flex-col items-center gap-2 px-4 py-8 text-center">
      <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-full bg-card text-muted-foreground">
        <NotebookPen className="size-6" />
      </span>
      <p className="font-medium">{title}</p>
      {hint && <p className="max-w-xs text-sm text-balance text-muted-foreground">{hint}</p>}
    </div>
  )
}

function HowToTab({ exercise }: { exercise: Exercise }) {
  const isEmpty = readHowToContent(exercise).isEmpty
  return (
    <>
      <StickyNote exerciseId={exercise.id} />
      {isEmpty ? <EmptyNote title={t('exercises.info.noSteps')} hint={t('exercises.info.noStepsHint')} /> : <ExerciseHowTo exercise={exercise} />}
    </>
  )
}

function MusclesTab({ exercise }: { exercise: Exercise }) {
  const hasMuscles = exercise.primaryMuscles.length + exercise.secondaryMuscles.length > 0
  if (!hasMuscles) return <EmptyNote title={t('exercises.info.noMuscles')} />
  return <ExerciseMuscles primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} />
}

/** A bottom sheet that shows how to do an exercise and which muscles it works, without leaving the current screen. */
export function ExerciseInfoSheet({ exercise, initialTab, onClose }: ExerciseInfoSheetProps) {
  const [tab, setTab] = useState(initialTab)
  const idPrefix = useId()
  const headingId = `${idPrefix}-name`
  // Once the sheet has been found, the hint that points to it is no longer needed.
  useEffect(markHowToSeen, [])

  return (
    <BottomSheet onClose={onClose} labelledBy={headingId} className={SHEET_CLASS}>
      <header className="flex shrink-0 flex-col gap-3 px-4 pb-3">
        <div className="flex items-center gap-3">
          <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} className="size-12 rounded-xl" />
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 id={headingId} className="text-lg leading-tight font-bold">{exercise.name}</h2>
            <p className="truncate text-sm text-muted-foreground">
              {formatMuscleLabel(exercise.group)} · {formatEquipmentLabel(exercise.equipment)}
            </p>
          </div>
          <button
            type="button"
            aria-label={t('exercises.info.close')}
            onClick={onClose}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-muted-foreground"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <TabSwitch idPrefix={idPrefix} selected={tab} onSelect={setTab} />
      </header>
      <div
        key={tab}
        id={`${idPrefix}-panel`}
        role="tabpanel"
        aria-labelledby={`${idPrefix}-tab-${tab}`}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-4"
      >
        {tab === 'howTo' ? <HowToTab exercise={exercise} /> : <MusclesTab exercise={exercise} />}
      </div>
      <footer className="shrink-0 border-t border-border px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:pb-3">
        <Link
          to={`/exercises/${exercise.id}`}
          onClick={onClose}
          className="flex min-h-12 items-center gap-3 rounded-xl bg-card px-4 py-2 active:bg-secondary"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-medium">{t('exercises.info.openFullPage')}</span>
            <span className="text-sm text-muted-foreground">{t('exercises.info.fullPageHint')}</span>
          </span>
          <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      </footer>
    </BottomSheet>
  )
}
