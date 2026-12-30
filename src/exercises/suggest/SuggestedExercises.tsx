import { useId } from 'react'
import type { Exercise } from '@/db/types'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { hasHowToContent } from '@/exercises/how-to-content'
import { HowToThumb } from '@/exercises/HowToThumb'
import { PickButton, type PickAction } from '@/session/PickButton'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { reasonText } from './reason-text'
import type { SuggestContext, Suggestion } from './suggest'

/** A short phone screen shows this many, so the full list still starts on screen. */
const SHORT_SCREEN_COUNT = 3

interface SuggestedExercisesProps {
  suggestions: Suggestion[]
  context: SuggestContext['kind']
  pickAction: PickAction
  onPick: (exercise: Exercise) => void
  onShowHowTo: (exercise: Exercise) => void
}

/** The few exercises that fit what is already there, above the picker's list. A tap picks one, like a row in the list. */
export function SuggestedExercises({ suggestions, context, pickAction, onPick, onShowHowTo }: SuggestedExercisesProps) {
  const headingId = useId()
  if (suggestions.length === 0) return null
  return (
    <section aria-labelledby={headingId} className="flex animate-[gs-fade-in_180ms_ease-out] flex-col -mx-[calc(0.5rem+1px)] rounded-2xl border border-border bg-card px-2 pt-2.5 pb-1">
      <h2 id={headingId} className="text-sm font-semibold text-muted-foreground">
        {t(context === 'replace' ? 'session.suggest.headingReplace' : 'session.suggest.heading')}
      </h2>
      <ul className="flex flex-col">
        {suggestions.map(({ exercise, reason }, index) => {
          const why = reasonText(reason, context)
          const hasHowTo = hasHowToContent(exercise)
          return (
            <li key={exercise.id} className={cn('flex items-stretch', index >= SHORT_SCREEN_COUNT && '[@media(max-height:700px)]:hidden')}>
              {hasHowTo && <HowToThumb exercise={exercise} onOpen={onShowHowTo} badgeRingClassName="ring-card" />}
              <button
                type="button"
                aria-label={t('session.suggest.pickLabel', { name: exercise.name, reason: why })}
                onClick={() => onPick(exercise)}
                className="flex min-h-13 min-w-0 flex-1 items-center gap-3 py-1.5 text-left active:opacity-70"
              >
                {!hasHowTo && <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} />}
                <span className="flex min-w-0 flex-col">
                  <span className="line-clamp-2 leading-snug font-medium">{exercise.name}</span>
                  <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">{why}</span>
                </span>
              </button>
              <PickButton exercise={exercise} action={pickAction} onPick={onPick} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
