import { NavLink } from 'react-router'
import { t, type TranslationKey } from '@/i18n/translate'
import { cn } from '@/lib/utils'

const LINKS: { to: string; labelKey: TranslationKey }[] = [
  { to: '/workout', labelKey: 'workout.tabs.start' },
  { to: '/templates', labelKey: 'workout.tabs.templates' },
  { to: '/history', labelKey: 'workout.tabs.history' },
]

/** Heading and Start | Templates | History switch shared by the three views of the Workout tab. */
export function WorkoutHeader() {
  return (
    <header className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">{t('workout.title')}</h1>
      <nav aria-label={t('workout.tabs.label')} className="grid grid-cols-3 gap-1 rounded-full bg-card p-1">
        {LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end
            replace
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center justify-center rounded-full text-sm font-semibold',
                isActive ? 'bg-secondary text-foreground' : 'text-muted-foreground',
              )
            }
          >
            {t(link.labelKey)}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}
