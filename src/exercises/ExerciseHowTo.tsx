import type { Exercise } from '@/db/types'
import { t } from '@/i18n/translate'
import { ExerciseAdviceList } from './ExerciseAdviceList'
import { ExerciseFigure } from './ExerciseFigure'
import { readHowToContent } from './how-to-content'

function StepList({ steps }: { steps: string[] }) {
  return (
    <section aria-label={t('exercises.detail.steps')} className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{t('exercises.detail.steps')}</h3>
      <ol className="flex list-none flex-col gap-3">
        {steps.map((step, index) => (
          <li key={index} className="flex items-start gap-3">
            <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold tabular-nums">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 leading-6">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** The start and end figure, the numbered steps and the safety advice for one exercise. Renders nothing when there is none. */
export function ExerciseHowTo({ exercise }: { exercise: Exercise }) {
  const { hasFigure, advice, steps } = readHowToContent(exercise)
  return (
    <>
      {hasFigure && <ExerciseFigure exerciseId={exercise.id} name={exercise.name} />}
      {steps.length > 0 && <StepList steps={steps} />}
      {advice && <ExerciseAdviceList advice={advice} />}
    </>
  )
}
