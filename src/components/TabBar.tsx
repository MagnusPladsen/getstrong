import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { CountBadge } from '@/components/CountBadge'
import { cn } from '@/lib/utils'
import { t, type TranslationKey } from '@/i18n/translate'
import { formatNotificationCount, useNotificationCount } from '@/social/notifications'

interface TabDefinition {
  labelKey: TranslationKey
  path: string
  /** Other routes that belong to this tab, e.g. History under Workout. */
  alsoActiveOn?: string[]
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
    labelKey: 'app.tabs.home',
    path: '/',
    icon: (
      <TabIcon>
        <path d="M3 11l9-7 9 7M5 10v10h14V10" />
      </TabIcon>
    ),
  },
  {
    labelKey: 'app.tabs.workout',
    path: '/workout',
    alsoActiveOn: ['/history', '/templates'],
    icon: (
      <TabIcon>
        <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />
      </TabIcon>
    ),
  },
  {
    labelKey: 'app.tabs.exercises',
    path: '/exercises',
    icon: (
      <TabIcon>
        <path d="M4 6h16M4 12h16M4 18h16" />
      </TabIcon>
    ),
  },
  {
    labelKey: 'app.tabs.progress',
    path: '/progress',
    icon: (
      <TabIcon>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </TabIcon>
    ),
  },
  {
    labelKey: 'app.tabs.profile',
    path: '/profile',
    icon: (
      <TabIcon>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
      </TabIcon>
    ),
  },
]

function isUnder(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

export default function TabBar() {
  const { pathname } = useLocation()
  const notificationCount = useNotificationCount()
  return (
    <nav
      aria-label={t('app.navLabel')}
      className="fixed inset-x-0 bottom-0 z-50 flex h-[var(--gs-tab-bar-height)] box-content border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:box-border lg:h-auto lg:w-[var(--gs-sidebar-width)] lg:flex-col lg:gap-1 lg:border-t-0 lg:border-r lg:p-4"
    >
      <span className="hidden px-3 pb-6 pt-2 font-display text-2xl font-bold text-primary lg:block">GetStrong</span>
      {TABS.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          aria-label={tab.path === '/' && notificationCount > 0 ? `${t(tab.labelKey)}, ${formatNotificationCount(notificationCount)}` : undefined}
          end={tab.path === '/'}
          className={({ isActive: isOnPath }) => {
            const isActive = isOnPath || (tab.alsoActiveOn ?? []).some((prefix) => isUnder(pathname, prefix))
            return cn(
              'flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-150 min-[360px]:text-xs',
              'lg:min-h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-base lg:hover:bg-muted',
              isActive ? 'text-primary lg:bg-muted' : 'text-muted-foreground lg:hover:text-foreground',
            )
          }}
        >
          <span className="relative">
            {tab.icon}
            {tab.path === '/' && <CountBadge count={notificationCount} className="absolute -right-2.5 -top-1.5" />}
          </span>
          {t(tab.labelKey)}
        </NavLink>
      ))}
    </nav>
  )
}
