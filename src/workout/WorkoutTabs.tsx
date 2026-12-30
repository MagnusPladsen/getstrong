import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { t, type TranslationKey } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { useWorkoutStatus } from '@/session/use-workout-status'
import { useWorkoutTabSwipe, WORKOUT_TAB_PATHS } from './use-workout-tab-swipe'

const LABEL_KEYS: TranslationKey[] = ['workout.tabs.start', 'workout.tabs.templates', 'workout.tabs.history']

/** Heading and Start | Templates | History switch shared by the three views of the Workout tab. */
export function WorkoutHeader() {
  const isRunning = !!useWorkoutStatus()
  return (
    <header className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">{t('workout.title')}</h1>
      <nav aria-label={t('workout.tabs.label')} className="grid grid-cols-3 gap-1 rounded-full bg-card p-1">
        {WORKOUT_TAB_PATHS.map((path, index) => (
          <NavLink
            key={path}
            to={path}
            end
            replace
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center justify-center rounded-full text-sm font-semibold',
                isActive ? 'bg-secondary text-foreground' : 'text-muted-foreground',
              )
            }
          >
            {/* While a workout runs, the first view is that workout, so it must not read "Start". */}
            {index === 0 && isRunning ? t('workout.tabs.current') : t(LABEL_KEYS[index])}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

interface WorkoutTabPageProps {
  children: ReactNode
  /** Sheets and dialogs, kept outside the part that slides. */
  overlays?: ReactNode
  /** Lets the content use two columns on a wide screen. */
  isWide?: boolean
}

/** Page frame for a view of the Workout tab: the shared header, then the content, which swipes sideways to the next view. */
export function WorkoutTabPage({ children, overlays, isWide = false }: WorkoutTabPageProps) {
  const swipeRef = useWorkoutTabSwipe()
  return (
    <main className={cn('mx-auto flex max-w-xl flex-col gap-6 overflow-x-clip p-4', isWide && 'lg:max-w-3xl')}>
      <WorkoutHeader />
      <div ref={swipeRef} className="flex min-h-[60dvh] flex-col gap-6">
        {children}
      </div>
      {overlays}
    </main>
  )
}
