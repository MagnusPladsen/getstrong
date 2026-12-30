import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { loadPastWorkouts } from './start-choices'
import { PastWorkoutRow } from './StartRows'
import { StartWithHelpButton } from './StartWithHelpButton'
import { DRAWER_CLASS, DRAWER_LINK_CLASS } from './TemplateDrawer'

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
        {workouts.map((workout) => (
          <li key={workout.session.id}>
            <PastWorkoutRow workout={workout} onRepeat={onRepeat} />
          </li>
        ))}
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
