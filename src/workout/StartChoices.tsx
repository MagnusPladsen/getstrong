import { ChevronRight, Play, Plus, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PopularBadge } from '@/community/PopularBadge'
import { formatRelativeDay } from '@/home/relative-day'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { templateDisplayName, workoutDisplayName } from '@/templates/template-display-name'
import type { StartChoicesData } from './start-choices'

const ROW_CLASS = 'flex min-h-14 w-full items-center gap-3 rounded-xl border border-border bg-card py-2 pl-4 pr-3 text-left active:bg-secondary'
const ROW_ICON_CLASS = 'flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary'

interface StartChoicesProps {
  choices: StartChoicesData
  popularTemplateIds?: ReadonlySet<string>
  /** Two columns of rows on a wide screen. Leave off inside a sheet, which is never wide. */
  isWide?: boolean
  onStartEmpty: () => void
  onStartTemplate: (templateId: string) => void
  onRepeat: (sessionId: string) => void
}

interface ChoiceSectionProps {
  title: string
  linkTo: string
  linkLabel: string
  children: ReactNode
}

function ChoiceSection({ title, linkTo, linkLabel, children }: ChoiceSectionProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Link to={linkTo} className="flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-medium text-primary">
          {linkLabel}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      {children}
    </section>
  )
}

/**
 * The three ways to start a workout, used by the Workout tab and by Home's Start workout sheet:
 * empty, from a template, or as a repeat of a past workout. One tap on a row starts it.
 */
export function StartChoices({ choices, popularTemplateIds, isWide = false, onStartEmpty, onStartTemplate, onRepeat }: StartChoicesProps) {
  const listClass = cn('flex flex-col gap-2', isWide && 'lg:grid lg:grid-cols-2')
  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        aria-label={t('workout.start.empty')}
        onClick={onStartEmpty}
        className="flex min-h-16 items-center gap-3 rounded-xl bg-primary px-4 py-2 text-left text-primary-foreground active:opacity-90"
      >
        <Plus aria-hidden="true" className="size-6 shrink-0" strokeWidth={2.5} />
        <span className="flex min-w-0 flex-col">
          <span className="font-bold">{t('workout.start.empty')}</span>
          <span className="text-sm opacity-80">{t('workout.start.emptyHint')}</span>
        </span>
      </button>
      <ChoiceSection title={t('workout.start.templatesTitle')} linkTo="/templates" linkLabel={t('workout.start.allTemplates', { count: choices.templateTotal })}>
        {choices.templates.length === 0 && <p className="text-sm text-muted-foreground">{t('workout.start.noTemplates')}</p>}
        <ul className={listClass}>
          {choices.templates.map((template) => {
            const name = templateDisplayName(template)
            return (
              <li key={template.id}>
                <button type="button" aria-label={t('workout.start.startNamed', { name })} onClick={() => onStartTemplate(template.id)} className={ROW_CLASS}>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex flex-wrap items-center gap-x-2 font-medium leading-snug">
                      {name}
                      {popularTemplateIds?.has(template.id) && <PopularBadge />}
                    </span>
                    <span className="text-sm text-muted-foreground">{t('templates.exerciseCount', { count: template.exercises.length })}</span>
                  </span>
                  <span aria-hidden="true" className={ROW_ICON_CLASS}>
                    <Play className="size-4 translate-x-px fill-current" />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </ChoiceSection>
      <ChoiceSection title={t('workout.start.recentTitle')} linkTo="/history" linkLabel={t('workout.tabs.history')}>
        {choices.workouts.length === 0 && <p className="text-sm text-muted-foreground">{t('workout.start.noWorkouts')}</p>}
        <ul className={listClass}>
          {choices.workouts.map(({ session, exerciseNames }) => {
            const name = workoutDisplayName(session)
            return (
              <li key={session.id}>
                <button type="button" aria-label={t('workout.start.repeatNamed', { name })} onClick={() => onRepeat(session.id)} className={ROW_CLASS}>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-medium leading-snug">{name}</span>
                    <span className="text-sm text-muted-foreground">
                      {formatRelativeDay(session.startedAt)} · {t('templates.exerciseCount', { count: exerciseNames.length })}
                    </span>
                  </span>
                  <span aria-hidden="true" className={ROW_ICON_CLASS}>
                    <RotateCcw className="size-4" />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </ChoiceSection>
    </div>
  )
}
