import { History, LayoutList, Plus, type LucideIcon } from 'lucide-react'
import { t } from '@/i18n/translate'
import type { StartChoicesData } from './start-choices'
import { StartWithHelpButton } from './StartWithHelpButton'
import type { StartDrawer } from './use-start-drawers'

interface StartChoicesProps {
  choices: StartChoicesData
  onStartEmpty: () => void
  onOpen: (drawer: StartDrawer) => void
}

interface DrawerButtonProps {
  Icon: LucideIcon
  label: string
  detail: string
  onOpen: () => void
}

function DrawerButton({ Icon, label, detail, onOpen }: DrawerButtonProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={label}
      onClick={onOpen}
      className="flex min-h-24 flex-col items-start gap-1.5 rounded-xl border border-border bg-card p-3 text-left active:bg-secondary"
    >
      <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
      <span className="flex flex-col gap-0.5">
        <span className="font-semibold leading-tight text-balance">{label}</span>
        <span className="text-sm text-muted-foreground">{detail}</span>
      </span>
    </button>
  )
}

/**
 * The ways to start a workout, used by the Workout tab and by Home's Start workout sheet, in order of weight:
 * an empty workout (filled), Start with help (tinted), then a template or a past workout, each behind its own drawer.
 */
export function StartChoices({ choices, onStartEmpty, onOpen }: StartChoicesProps) {
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        aria-label={t('workout.start.empty')}
        onClick={onStartEmpty}
        className="flex min-h-16 items-center gap-3 rounded-xl bg-primary px-4 py-2 text-left text-primary-foreground active:opacity-90"
      >
        <Plus aria-hidden="true" className="size-6 shrink-0" strokeWidth={2.5} />
        <span className="flex min-w-0 flex-col">
          <span className="text-lg font-bold leading-tight">{t('workout.start.empty')}</span>
          <span className="text-sm opacity-90">{t('workout.start.emptyHint')}</span>
        </span>
      </button>
      <StartWithHelpButton onOpen={() => onOpen('help')} />
      <div className="grid grid-cols-2 gap-3">
        <DrawerButton
          Icon={LayoutList}
          label={t('workout.start.templatesTitle')}
          detail={choices.templateCount > 0 ? t('workout.start.templateCount', { count: choices.templateCount }) : t('workout.start.noneYet')}
          onOpen={() => onOpen('templates')}
        />
        <DrawerButton
          Icon={History}
          label={t('workout.start.recentTitle')}
          detail={choices.workoutCount > 0 ? t('workout.start.workoutCount', { count: choices.workoutCount }) : t('workout.start.noneYet')}
          onOpen={() => onOpen('workouts')}
        />
      </div>
    </div>
  )
}
