import { ChevronUp } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { t } from '@/i18n/translate'
import { formatDuration } from '@/lib/parse-number'
import { useNow } from '@/lib/use-now'
import { usePublishedHeight } from '@/lib/use-published-height'
import { cn } from '@/lib/utils'
import { remainingSec, type RestTimerState } from '@/rest-timer/rest-timer'
import { useRestTimerState } from '@/rest-timer/rest-timer-context'
import ElapsedTimer from './ElapsedTimer'
import { isWorkoutBarShown, useWorkoutStatus, type WorkoutStatus } from './use-workout-status'
import { BAR_HEIGHT_VARIABLE, useIsNextSetDue } from './workout-bar-state'
import { handoffPart } from './drawer/handoff-parts'

const REST_TICK_MS = 250
/** Three rings, each a full-size circle that scales up from the dot and fades, so only transform and opacity change. */
const RADAR_RING_DELAYS_MS = [0, 600, 1200]

function formatSetProgress({ doneSets, totalSets }: WorkoutStatus): string {
  if (totalSets === 0) return t('session.bar.noSets')
  return t('session.bar.setProgress', { done: doneSets, count: totalSets })
}

function StatusDot({ isDue, isResting }: { isDue: boolean; isResting: boolean }) {
  if (isDue) {
    return (
      <span aria-hidden="true" {...handoffPart('fade')} className="relative flex size-11 shrink-0 items-center justify-center">
        {RADAR_RING_DELAYS_MS.map((delayMs) => (
          <span
            key={delayMs}
            className="absolute size-11 rounded-full border-[3px] border-primary opacity-0 motion-safe:animate-[gs-radar_1800ms_cubic-bezier(0.2,0.6,0.4,1)_infinite] motion-safe:will-change-transform motion-reduce:size-8 motion-reduce:opacity-70"
            style={{ animationDelay: `${delayMs}ms` }}
          />
        ))}
        <span className="relative size-3.5 rounded-full bg-primary shadow-[0_0_10px_var(--gs-accent)]" />
      </span>
    )
  }
  return (
    <span aria-hidden="true" {...handoffPart('fade')} className="relative flex size-3 shrink-0 items-center justify-center">
      {!isResting && <span className="absolute inset-0 rounded-full bg-primary motion-safe:animate-ping" />}
      <span className={cn('relative size-2.5 rounded-full', isResting ? 'bg-rest' : 'bg-primary')} />
    </span>
  )
}

function RestCountdown({ rest }: { rest: RestTimerState }) {
  const now = useNow(REST_TICK_MS)
  const remaining = remainingSec(rest, now)
  const percentLeft = rest.durationSec > 0 ? Math.min(100, (remaining / rest.durationSec) * 100) : 0
  return (
    <>
      <span {...handoffPart('fade')} className="flex flex-col items-end leading-tight">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-rest">{t('session.bar.rest')}</span>
        <span className="font-display text-lg font-bold tabular-nums text-rest">{formatDuration(remaining)}</span>
      </span>
      <span aria-hidden="true" {...handoffPart('fade')} className="absolute inset-x-4 top-0 h-0.5 overflow-hidden rounded-full bg-border">
        <span className="block h-full bg-rest transition-[width] duration-200 ease-linear" style={{ width: `${percentLeft}%` }} />
      </span>
    </>
  )
}

function describeBar(status: WorkoutStatus, rest: RestTimerState | undefined, isDue: boolean): string {
  if (isDue) return t('session.bar.openDue', { name: status.name })
  const params = { name: status.name, progress: formatSetProgress(status) }
  return rest ? t('session.bar.openResting', params) : t('session.bar.open', params)
}

interface WorkoutBarFaceProps {
  status: WorkoutStatus
  rest?: RestTimerState
  isDue: boolean
  /** Extra classes for the link, e.g. the wide-screen card shape. */
  className?: string
  /** Extra classes for the coloured surface behind the link's content. */
  surfaceClassName?: string
}

/**
 * What the minimised workout looks like: a grab handle on its top edge, the name, the sets done, the clock
 * or the rest countdown, and an arrow up. One link that opens the workout. Its tint and edge are a layer of
 * their own, and its pieces are marked, so the phone's drawer can turn the bar into the top of the open workout.
 */
export function WorkoutBarFace({ status, rest, isDue, className, surfaceClassName }: WorkoutBarFaceProps) {
  return (
    <Link
      to="/workout"
      aria-label={describeBar(status, rest, isDue)}
      // The padding holds the room of the surface's 1px edge.
      className={cn(
        'group relative isolate flex min-h-[3.75rem] items-center gap-3 overflow-hidden rounded-t-2xl px-[calc(1rem+1px)] pt-[calc(0.875rem+1px)] pb-2 focus-visible:outline-2 focus-visible:outline-primary',
        className,
      )}
    >
      <span
        aria-hidden="true"
        {...handoffPart('surface')}
        className={cn(
          'absolute inset-0 -z-10 rounded-[inherit] border border-b-0 bg-card transition-colors duration-150 group-hover:bg-secondary',
          isDue ? 'border-primary' : 'border-primary/40',
          surfaceClassName,
        )}
      />
      {/* Says "pull me up" the way every sheet in the app does. Same size and place as the grabber of the open workout. */}
      <span aria-hidden="true" data-testid="workout-bar-handle" className="absolute top-1.5 left-1/2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-muted-foreground/50 lg:hidden" />
      <StatusDot isDue={isDue} isResting={rest !== undefined} />
      <span className="relative flex min-w-0 flex-1 flex-col">
        <span {...handoffPart('fade')} className="truncate font-semibold">{isDue ? t('session.bar.nextSetDue') : status.name}</span>
        {/* The set count travels to the toolbar when the workout opens; what follows it on the line goes along and fades. */}
        <span {...(isDue ? {} : handoffPart('sets'))} className="flex gap-1 text-xs tabular-nums text-muted-foreground">
          {isDue ? <span {...handoffPart('fade')} className="truncate">{status.name}</span> : <span className="whitespace-nowrap">{formatSetProgress(status)}</span>}
          {rest && (
            <span {...handoffPart('fade')} className="flex gap-1">
              <span aria-hidden="true">·</span>
              <ElapsedTimer startedAt={status.startedAt} className="tabular-nums" />
            </span>
          )}
        </span>
      </span>
      {rest ? (
        <RestCountdown rest={rest} />
      ) : isDue ? (
        <span {...handoffPart('fade')} className="relative rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">{t('session.bar.go')}</span>
      ) : (
        <ElapsedTimer startedAt={status.startedAt} {...handoffPart('clock')} className="relative font-display text-lg font-bold tabular-nums text-primary" />
      )}
      <span aria-hidden="true" {...handoffPart('arrow')} className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
        <ChevronUp className="size-5" />
      </span>
    </Link>
  )
}

/** Tells a screen reader once that the rest is over. */
export function RestOverAnnouncement({ isDue }: { isDue: boolean }) {
  return <span role="status" className="sr-only">{isDue ? t('session.bar.restOver') : ''}</span>
}

function FloatingWorkoutBar({ status, rest, isDue }: { status: WorkoutStatus; rest?: RestTimerState; isDue: boolean }) {
  const barRef = usePublishedHeight<HTMLDivElement>(BAR_HEIGHT_VARIABLE)
  return (
    <div
      ref={barRef}
      className="fixed inset-x-0 z-40 mx-auto max-w-xl motion-safe:animate-[gs-rise_250ms_ease-out] lg:right-[var(--gs-floating-gap)] lg:left-auto lg:mx-0 lg:w-96 lg:pt-3"
      style={{ bottom: 'calc(var(--gs-tab-bar-height) + env(safe-area-inset-bottom) + var(--gs-floating-gap))' }}
    >
      {isDue && <DueGlow />}
      <WorkoutBarFace status={status} rest={rest} isDue={isDue} className="shadow-lg lg:rounded-2xl lg:pt-[calc(0.5rem+1px)] lg:pb-[calc(0.5rem+1px)]" surfaceClassName="lg:border-b" />
      <RestOverAnnouncement isDue={isDue} />
    </div>
  )
}

/** A soft pulse around the bar while the next set is due. */
export function DueGlow() {
  return (
    <span
      aria-hidden="true"
      data-testid="workout-bar-glow"
      className="pointer-events-none absolute inset-x-0 top-0 bottom-0 rounded-t-2xl opacity-0 shadow-[0_0_28px_4px_color-mix(in_srgb,var(--gs-accent)_60%,transparent)] motion-safe:animate-[gs-glow_1800ms_ease-in-out_infinite] lg:top-3 lg:rounded-2xl"
    />
  )
}

/**
 * The wide-screen bar while a workout is open: a floating card that leads back to it, with its rest countdown
 * and a radar pulse when the next set is due. On phones the workout drawer shows the same face.
 */
export function ActiveWorkoutBar() {
  const { pathname } = useLocation()
  const status = useWorkoutStatus()
  const rest = useRestTimerState()
  const isDue = useIsNextSetDue(pathname, status?.sessionId, rest)
  if (!isWorkoutBarShown(pathname, status)) return null
  return <FloatingWorkoutBar status={status} rest={rest} isDue={isDue} />
}
