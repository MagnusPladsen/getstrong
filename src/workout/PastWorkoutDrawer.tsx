import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, RotateCcw } from 'lucide-react'
import { Link } from 'react-router'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import { formatRelativeDay } from '@/home/relative-day'
import { t } from '@/i18n/translate'
import { workoutDisplayName } from '@/templates/template-display-name'
import { loadPastWorkouts } from './start-choices'
import { StartWithHelpButton } from './StartWithHelpButton'
import { DRAWER_CLASS, DRAWER_LINK_CLASS, DRAWER_ROW_CLASS, DRAWER_ROW_ICON_CLASS } from './TemplateDrawer'

interface PastWorkoutDrawerProps {
  onRepeat: (sessionId: string) => void
  /** Opens Start with help, offered when there is nothing to repeat yet. */
  onHelp: () => void
  onClose: () => void
}

/** The "Repeat a past workout" drawer: the latest finished workouts, newest first. A tap starts a copy. */
export function PastWorkoutDrawer({ onRepeat, onHelp, onClose }: PastWorkoutDrawerProps) {
  const workouts = useLiveQuery(() => loadPastWorkouts(db), [])
  if (!workouts) return null
  return (
    <BottomSheet title={t('workout.start.recentTitle')} onClose={onClose} className={DRAWER_CLASS}>
      {workouts.length === 0 && (
        <div className="flex flex-col gap-3 py-4">
          <p className="text-center text-muted-foreground">{t('workout.start.noWorkouts')}</p>
          <StartWithHelpButton onOpen={onHelp} />
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {workouts.map(({ session, exerciseCount }) => {
          const name = workoutDisplayName(session)
          return (
            <li key={session.id}>
              <button type="button" aria-label={t('workout.start.repeatNamed', { name })} onClick={() => onRepeat(session.id)} className={DRAWER_ROW_CLASS}>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium leading-snug">{name}</span>
                  <span className="text-sm text-muted-foreground">
                    {formatRelativeDay(session.startedAt)} · {t('templates.exerciseCount', { count: exerciseCount })}
                  </span>
                </span>
                <span aria-hidden="true" className={DRAWER_ROW_ICON_CLASS}>
                  <RotateCcw className="size-4" />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {workouts.length > 0 && (
        <Link to="/history" onClick={onClose} className={DRAWER_LINK_CLASS}>
          {t('workout.start.openHistory')}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      )}
    </BottomSheet>
  )
}
