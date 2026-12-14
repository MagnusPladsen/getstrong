import { ShieldAlert, Users } from 'lucide-react'
import type { ExerciseAdvice } from './exercise-advice'
import { t } from '@/i18n/translate'

const ITEM_CLASS = 'flex items-start gap-2 rounded-lg border border-border bg-card p-3 text-sm'

/** Recommended safety points for an exercise: spotter, experience level and short tips. */
export function ExerciseAdviceList({ advice }: { advice: ExerciseAdvice }) {
  return (
    <section aria-label={t('exercises.advice.title')} className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{t('exercises.advice.title')}</h3>
      <ul className="flex flex-col gap-2">
        {advice.spotter && (
          <li className={ITEM_CLASS}>
            <Users aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <span><strong>{t('exercises.advice.spotterLead')}</strong> {t('exercises.advice.spotterRest')}</span>
          </li>
        )}
        {advice.advanced && (
          <li className={ITEM_CLASS}>
            <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <span><strong>{t('exercises.advice.advancedLead')}</strong> {t('exercises.advice.advancedRest')}</span>
          </li>
        )}
        {advice.tips?.map((tip) => (
          <li key={tip} className={ITEM_CLASS}>
            <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
            <span>{tip}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
