import { useLiveQuery } from 'dexie-react-hooks'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { db } from '@/db/db'
import { cn } from '@/lib/utils'
import { getActiveSession } from '@/session/session-repo'

interface TabDefinition {
  label: string
  path: string
  icon: ReactNode
}

function TabIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const TABS: TabDefinition[] = [
  {
    label: 'Start',
    path: '/',
    icon: (
      <TabIcon>
        <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />
      </TabIcon>
    ),
  },
  {
    label: 'History',
    path: '/history',
    icon: (
      <TabIcon>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </TabIcon>
    ),
  },
  {
    label: 'Exercises',
    path: '/exercises',
    icon: (
      <TabIcon>
        <path d="M4 6h16M4 12h16M4 18h16" />
      </TabIcon>
    ),
  },
  {
    label: 'Progress',
    path: '/progress',
    icon: (
      <TabIcon>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </TabIcon>
    ),
  },
  {
    label: 'Profile',
    path: '/profile',
    icon: (
      <TabIcon>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
      </TabIcon>
    ),
  },
]

function useStartTabLabel(): string {
  const hasActiveWorkout = useLiveQuery(async () => (await getActiveSession(db)) !== undefined, [], false)
  return hasActiveWorkout ? 'Workout' : 'Start'
}

export default function TabBar() {
  const startLabel = useStartTabLabel()
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 flex h-[var(--gs-tab-bar-height)] box-content border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:box-border lg:h-auto lg:w-[var(--gs-sidebar-width)] lg:flex-col lg:gap-1 lg:border-t-0 lg:border-r lg:p-4"
    >
      <span className="hidden px-3 pb-6 pt-2 font-display text-2xl font-bold text-primary lg:block">GetStrong</span>
      {TABS.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end={tab.path === '/'}
          className={({ isActive }) =>
            cn(
              'flex min-h-11 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-150',
              'lg:min-h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-base lg:hover:bg-muted',
              isActive ? 'text-primary lg:bg-muted' : 'text-muted-foreground lg:hover:text-foreground',
            )
          }
        >
          {tab.icon}
          {tab.path === '/' ? startLabel : tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
