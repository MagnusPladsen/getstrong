import { Link } from 'react-router'
import { t } from '@/i18n/translate'
import { useWorkoutStatus } from './use-workout-status'

/** Empty-state button to the workout page that says "Open your workout" when one is already running. */
export function StartOrResumeLink() {
  const status = useWorkoutStatus()
  return (
    <Link to="/workout" className="flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground">
      {status ? t('session.startOrResume.open') : t('session.startOrResume.start')}
    </Link>
  )
}
