import { Dumbbell, Play } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { CountBadge } from '@/components/CountBadge'
import { cn } from '@/lib/utils'
import { t, type TranslationKey } from '@/i18n/translate'
import { useWorkoutStatus } from '@/session/use-workout-status'
import { formatNotificationCount, useNotificationCount } from '@/social/notifications'

interface TabDefinition {
  labelKey: TranslationKey
  path: string
  /** Other routes that belong to this tab, e.g. History under Workout. */
  alsoActiveOn?: string[]
  /** Routes under this tab's path that belong to another tab. */
  notActiveOn?: string[]
  /** The raised round button in the middle of the phone tab bar. */
  isCentre?: boolean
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

/** Opened from Progress and leading back to it, although their address starts with /profile. */
const PROGRESS_PAGES_UNDER_PROFILE = ['/profile/lifted', '/profile/records']

const TABS: TabDefinition[] = [
  {
    labelKey: 'app.tabs.home',
    path: '/',
    icon: (
      <TabIcon>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" />
        <path d="M9.5 21v-6h5v6" />
      </TabIcon>
    ),
  },
  {
    labelKey: 'app.tabs.exercises',
    path: '/exercises',
    icon: (
      <TabIcon>
        <path d="M9 6h11M9 12h11M9 18h11" />
        <path d="M4 6h.01M4 12h.01M4 18h.01" />
      </TabIcon>
    ),
  },
  {
    labelKey: 'app.tabs.workout',
    path: '/workout',
    alsoActiveOn: ['/history', '/templates'],
    isCentre: true,
    icon: (
      <TabIcon>
        <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />
      </TabIcon>
    ),
  },
  {
    labelKey: 'app.tabs.progress',
    path: '/progress',
    alsoActiveOn: PROGRESS_PAGES_UNDER_PROFILE,
    icon: (
      <TabIcon>
        <path d="M3 20h18" />
        <path d="M7 20v-7M12 20V5M17 20v-10" />
      </TabIcon>
    ),
  },
  {
    labelKey: 'app.tabs.profile',
    path: '/profile',
    notActiveOn: PROGRESS_PAGES_UNDER_PROFILE,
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

function isTabActive(tab: TabDefinition, pathname: string): boolean {
  if (tab.path === '/') return pathname === '/'
  if (tab.notActiveOn?.some((prefix) => isUnder(pathname, prefix))) return false
  return [tab.path, ...(tab.alsoActiveOn ?? [])].some((prefix) => isUnder(pathname, prefix))
}

/** The phone's centre button: a raised accent circle that starts a workout, or resumes the one that is open. */
function CentreButtonIcon({ isRunning, isActive }: { isRunning: boolean; isActive: boolean }) {
  // A dumbbell, not a plus: the plus at the top of Exercises already means "new exercise".
  const Icon = isRunning ? Play : Dumbbell
  return (
    <span aria-hidden="true" className="relative h-6 w-14 lg:hidden">
      <span
        className={cn(
          'absolute -bottom-0.5 left-0 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-card transition-transform duration-150 group-active:scale-95',
          isActive ? 'shadow-[0_0_18px_color-mix(in_srgb,var(--gs-accent)_45%,transparent)]' : 'shadow-[0_4px_12px_rgb(0_0_0/0.35)]',
        )}
      >
        <Icon className={cn(isRunning ? 'size-6 translate-x-0.5 fill-current' : 'size-7')} strokeWidth={isRunning ? 2.5 : 2.25} />
      </span>
    </span>
  )
}

interface TabBarProps {
  /**
   * The open workout drawer covers the phone's tab bar: it is not painted and takes no taps or focus.
   * The drawer slides it away itself, so this only says where it rests. Never set on a wide screen: the sidebar always stays.
   */
  isHiddenOnPhone?: boolean
}

export default function TabBar({ isHiddenOnPhone = false }: TabBarProps) {
  const { pathname } = useLocation()
  const notificationCount = useNotificationCount()
  const isRunning = !!useWorkoutStatus()

  /** Only the phone's centre button turns into Resume; the desktop sidebar keeps its plain list of names. */
  function labelFor(tab: TabDefinition): ReactNode {
    if (!tab.isCentre || !isRunning) return t(tab.labelKey)
    return (
      <>
        <span className="lg:hidden">{t('app.tabs.resume')}</span>
        <span className="hidden lg:inline">{t(tab.labelKey)}</span>
      </>
    )
  }

  function ariaLabelFor(tab: TabDefinition): string | undefined {
    if (tab.isCentre && isRunning) return t('app.tabs.resumeWorkout')
    if (tab.path === '/' && notificationCount > 0) return `${t(tab.labelKey)}, ${formatNotificationCount(notificationCount)}`
    return undefined
  }

  return (
    <nav
      data-tab-bar
      aria-label={t('app.navLabel')}
      aria-hidden={isHiddenOnPhone || undefined}
      {...(isHiddenOnPhone ? { inert: '' } : {})}
      className={cn(
        'fixed inset-x-0 bottom-0 z-50 flex h-[var(--gs-tab-bar-height)] box-content border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:box-border lg:flex lg:h-auto lg:w-[var(--gs-sidebar-width)] lg:flex-col lg:gap-1 lg:border-t-0 lg:border-r lg:p-4',
        isHiddenOnPhone && 'invisible',
      )}
    >
      <span className="hidden px-3 pb-6 pt-2 font-display text-2xl font-bold text-primary lg:block">GetStrong</span>
      {TABS.map((tab) => {
        const isActive = isTabActive(tab, pathname)
        return (
          <Link
            key={tab.path}
            to={tab.path}
            aria-label={ariaLabelFor(tab)}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'group flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-150 min-[360px]:text-xs',
              'lg:min-h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-base lg:hover:bg-muted',
              isActive ? 'text-primary lg:bg-muted' : tab.isCentre ? 'font-semibold text-foreground lg:font-medium lg:text-muted-foreground lg:hover:text-foreground' : 'text-muted-foreground lg:hover:text-foreground',
            )}
          >
            {tab.isCentre && <CentreButtonIcon isRunning={isRunning} isActive={isActive} />}
            <span className={cn('relative', tab.isCentre && 'hidden lg:block')}>
              {tab.icon}
              {tab.path === '/' && <CountBadge count={notificationCount} className="absolute -right-2.5 -top-1.5" />}
            </span>
            {labelFor(tab)}
          </Link>
        )
      })}
    </nav>
  )
}
