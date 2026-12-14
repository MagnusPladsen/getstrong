import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpen, History } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { db } from '@/db/db'
import { ProgressSection } from '@/progress/ProgressSection'
import { RepMaxSection } from '@/progress/RepMaxSection'
import type { Muscle } from '@/db/types'
import { getExercise } from './exercise-repo'
import { MuscleDiagram } from './MuscleDiagram'
import { formatMuscleLabel } from './muscles'
import { StickyNoteEditor } from './StickyNoteEditor'
import { ExerciseHistorySection } from './ExerciseHistorySection'
import { ExerciseThumb } from './ExerciseThumb'
import { CustomBadge } from './CustomBadge'
import { ExerciseFigure } from './ExerciseFigure'
import { hasExerciseFigure } from './exercise-figures'
import { getExerciseAdvice } from './exercise-advice'
import { ExerciseAdviceList } from './ExerciseAdviceList'
import { BackButton } from '@/components/BackButton'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { ArticleTeaser } from '@/help/ArticleTeaser'
import { t } from '@/i18n/translate'

function MuscleChips({ title, muscles }: { title: string; muscles: Muscle[] }) {
  if (muscles.length === 0) return null
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-sm text-muted-foreground">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {muscles.map((muscle) => (
          <li key={muscle} className="rounded-full border border-border bg-card px-3 py-1 text-sm">
            {formatMuscleLabel(muscle)}
          </li>
        ))}
      </ul>
    </section>
  )
}

const JUMP_LINK_CLASS = 'flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium'

function scrollToSection(sectionId: string) {
  document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function JumpLinks({ hasInstructions }: { hasInstructions: boolean }) {
  return (
    <nav aria-label={t('exercises.detail.jumpTo')} className="flex flex-wrap gap-2 lg:col-span-2">
      {hasInstructions && (
        <button type="button" onClick={() => scrollToSection('exercise-how-to')} className={JUMP_LINK_CLASS}>
          <BookOpen aria-hidden="true" className="size-4" />
          {t('exercises.detail.howTo')}
        </button>
      )}
      <button type="button" onClick={() => scrollToSection('exercise-history')} className={JUMP_LINK_CLASS}>
        <History aria-hidden="true" className="size-4" />
        {t('exercises.detail.history')}
      </button>
    </nav>
  )
}

export default function ExerciseDetailPage() {
  const { exerciseId = '' } = useParams()
  const exercise = useLiveQuery(
    async () => (await getExercise(db, exerciseId)) ?? null,
    [exerciseId],
  )

  if (exercise === undefined) return null
  if (exercise === null) return <NotFoundMessage title={t('exercises.notFound')} backTo="/exercises" backLabel={t('exercises.backToList')} />
  const hasFigure = !exercise.isCustom && hasExerciseFigure(exercise.id)
  const advice = exercise.isCustom ? undefined : getExerciseAdvice(exercise.id)
  const hasHowTo = hasFigure || advice !== undefined || exercise.instructions.length > 0

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10">
      <div className="lg:col-span-2">
        <BackButton fallback="/exercises" label={t('exercises.title')} />
      </div>
      <header className="flex items-center gap-3 lg:col-span-2">
        <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} className="size-16 rounded-xl" />
        <div className="flex flex-1 flex-col items-start gap-1">
          <h1 className="text-2xl font-bold">{exercise.name}</h1>
          {exercise.isCustom && <CustomBadge />}
        </div>
        {exercise.isCustom && (
          <Link
            to={`/exercises/${exercise.id}/edit`}
            className="flex min-h-11 items-center rounded-lg border border-border px-4"
          >
            {t('exercises.detail.edit')}
          </Link>
        )}
      </header>
      <JumpLinks hasInstructions={hasHowTo} />
      <div className="flex flex-col gap-4 lg:sticky lg:top-6">
        <MuscleDiagram primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} />
        <MuscleChips title={t('exercises.detail.primaryMuscles')} muscles={exercise.primaryMuscles} />
        <MuscleChips title={t('exercises.detail.secondaryMuscles')} muscles={exercise.secondaryMuscles} />
      </div>
      <div className="flex flex-col gap-4">
        <StickyNoteEditor key={exercise.id} exerciseId={exercise.id} />
        {hasHowTo && (
          <section id="exercise-how-to" aria-label={t('exercises.detail.howTo')} className="flex scroll-mt-4 flex-col gap-2">
            <h2 className="text-lg font-semibold">{t('exercises.detail.howTo')}</h2>
            {hasFigure && <ExerciseFigure exerciseId={exercise.id} name={exercise.name} />}
            {advice && <ExerciseAdviceList advice={advice} />}
            <ol className="flex list-decimal flex-col gap-2 pl-5">
              {exercise.instructions.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
            <ArticleTeaser slug="control-beats-heavy" />
          </section>
        )}
        <ProgressSection key={`progress-${exercise.id}`} exercise={exercise} />
        <RepMaxSection key={`rep-max-${exercise.id}`} exercise={exercise} />
        <ExerciseHistorySection key={`history-${exercise.id}`} exercise={exercise} />
      </div>
    </main>
  )
}
