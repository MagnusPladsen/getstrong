import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { t } from '@/i18n/translate'
import type { StartChoicesData } from './start-choices'
import { PastWorkoutRow, TemplateStartRow } from './StartRows'
import type { StartDrawer } from './use-start-drawers'

interface StartListsProps {
  choices: StartChoicesData
  popularTemplateIds?: ReadonlySet<string>
  onStartTemplate: (templateId: string) => void
  onRepeat: (sessionId: string) => void
  onOpen: (drawer: StartDrawer) => void
}

interface StartListSectionProps {
  title: string
  seeAllLabel: string
  onSeeAll: () => void
  children: ReactNode
}

function StartListSection({ title, seeAllLabel, onSeeAll, children }: StartListSectionProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-lg font-semibold">{title}</h2>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={seeAllLabel}
          onClick={onSeeAll}
          className="-mr-1 flex min-h-11 shrink-0 items-center gap-0.5 pl-3 text-sm font-medium text-primary"
        >
          {t('workout.start.seeAll')}
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>
      <ul className="flex flex-col gap-2">{children}</ul>
    </section>
  )
}

/**
 * The short lists under the chooser on the Workout page: a few templates and the latest workouts, one tap each.
 * "See all" opens the same drawer as the chooser's button. A list with nothing in it is left out.
 */
export function StartLists({ choices, popularTemplateIds, onStartTemplate, onRepeat, onOpen }: StartListsProps) {
  return (
    <>
      {choices.templates.length > 0 && (
        <StartListSection title={t('workout.start.templatesSection')} seeAllLabel={t('workout.start.seeAllTemplates')} onSeeAll={() => onOpen('templates')}>
          {choices.templates.map((template) => (
            <li key={template.id}>
              <TemplateStartRow template={template} isPopular={popularTemplateIds?.has(template.id) ?? false} onStart={onStartTemplate} />
            </li>
          ))}
        </StartListSection>
      )}
      {choices.workouts.length > 0 && (
        <StartListSection title={t('workout.start.recentSection')} seeAllLabel={t('workout.start.seeAllWorkouts')} onSeeAll={() => onOpen('workouts')}>
          {choices.workouts.map((workout) => (
            <li key={workout.session.id}>
              <PastWorkoutRow workout={workout} onRepeat={onRepeat} />
            </li>
          ))}
        </StartListSection>
      )}
    </>
  )
}
