import { ChevronUp } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { usePublishedHeight } from '@/lib/use-published-height'
import { useVerticalSwipe } from '@/lib/use-vertical-swipe'
import ElapsedTimer from './ElapsedTimer'
import { useWorkoutStatus, type WorkoutStatus } from './use-workout-status'

const BAR_HEIGHT_VARIABLE = '--gs-workout-bar-height'
/** The workout page and its own finish screen already show it, so the bar would only repeat it. */
function isShownOnPage(pathname: string, sessionId: string): boolean {
  return pathname !== '/workout' && pathname !== `/done/${sessionId}`
}

function formatSetProgress({ doneSets, totalSets }: WorkoutStatus): string {
  if (totalSets === 0) return 'No sets yet'
  return `${doneSets} of ${totalSets} sets`
}

function WorkoutBar({ status }: { status: WorkoutStatus }) {
  const barRef = usePublishedHeight<HTMLDivElement>(BAR_HEIGHT_VARIABLE)
  const navigate = useNavigate()
  const openSwipe = useVerticalSwipe('up', () => void navigate('/workout'))
  return (
    <div
      ref={barRef}
      className="fixed inset-x-0 z-40 mx-auto max-w-xl motion-safe:animate-[gs-rise_250ms_ease-out] lg:right-[var(--gs-floating-gap)] lg:left-auto lg:mx-0 lg:w-96 lg:pt-3"
      style={{ bottom: 'calc(var(--gs-tab-bar-height) + env(safe-area-inset-bottom) + var(--gs-floating-gap))' }}
    >
      <Link
        {...openSwipe}
        to="/workout"
        aria-label={`Open workout: ${status.name}, ${formatSetProgress(status)}`}
        className="flex min-h-14 items-center gap-3 rounded-t-2xl border border-b-0 border-primary/40 bg-card px-4 py-2 shadow-lg transition-colors duration-150 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary lg:rounded-2xl lg:border-b"
      >
        <span aria-hidden="true" className="relative flex size-2.5 shrink-0">
          <span className="absolute inset-0 rounded-full bg-primary motion-safe:animate-ping" />
          <span className="relative size-2.5 rounded-full bg-primary" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">{status.name}</span>
          <span className="text-xs text-muted-foreground">{formatSetProgress(status)}</span>
        </span>
        <ElapsedTimer startedAt={status.startedAt} className="font-display text-lg font-bold tabular-nums text-primary" />
        <ChevronUp aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </div>
  )
}

/** A bar above the tab bar while a workout is open, so you can browse the app and jump back in. */
export function ActiveWorkoutBar() {
  const { pathname } = useLocation()
  const status = useWorkoutStatus()
  if (!status || !isShownOnPage(pathname, status.sessionId)) return null
  return <WorkoutBar status={status} />
}
