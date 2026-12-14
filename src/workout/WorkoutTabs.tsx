import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'

const LINKS = [
  { to: '/workout', label: 'Start' },
  { to: '/templates', label: 'Templates' },
  { to: '/history', label: 'History' },
]

/** Heading and Start | Templates | History switch shared by the three views of the Workout tab. */
export function WorkoutHeader() {
  return (
    <header className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Workout</h1>
      <nav aria-label="Workout views" className="grid grid-cols-3 gap-1 rounded-full bg-card p-1">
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
            {link.label}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}
