import { useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { usePublishedHeight } from '@/lib/use-published-height'
import RestTimerBanner from '@/rest-timer/RestTimerBanner'
import { useRestTimerControls, useRestTimerState } from '@/rest-timer/rest-timer-context'
import { DueGlow, RestOverAnnouncement, WorkoutBarFace } from './ActiveWorkoutBar'
import { BAR_HEIGHT_VARIABLE, useIsNextSetDue } from './workout-bar-state'
import { BAR_ATTRIBUTE } from './drawer/drawer-gesture'
import { handoffPart } from './drawer/handoff-parts'
import { WorkoutPresentationContext } from './drawer/presentation'
import { useWorkoutDrawer } from './drawer/use-workout-drawer'
import { isFirstPageOfLaunch, useMinimizeWorkout } from './use-minimize-workout'
import { isWorkoutDrawerShown, type WorkoutStatus } from './use-workout-status'

const WORKOUT_PATH = '/workout'

/** `inert` keeps taps, focus and screen readers out of the half that is not showing. (Not in this React version's types.) */
function inertWhen(isInert: boolean): { inert?: '' } {
  return isInert ? { inert: '' } : {}
}

interface DrawerProps {
  status: WorkoutStatus
  isOpen: boolean
  isRestored: boolean
  children: ReactNode
}

function Drawer({ status, isOpen, isRestored, children }: DrawerProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const rest = useRestTimerState()
  const { adjust, skip } = useRestTimerControls()
  const isDue = useIsNextSetDue(location.pathname, status.sessionId, rest)
  const minimize = useMinimizeWorkout()
  // Decided once: a launch or a reload shows the drawer where it was, a workout started just now rises into place.
  const [isInstantOnMount] = useState(() => isRestored || isFirstPageOfLaunch(location))
  const { sheetRef, scrimRef, faceRef, contentRef, scrollerRef } = useWorkoutDrawer({
    isOpen,
    isInstantOnMount,
    onOpen: () => void navigate(WORKOUT_PATH),
    onMinimise: minimize,
  })
  const barRef = usePublishedHeight<HTMLDivElement>(BAR_HEIGHT_VARIABLE)
  return (
    <>
      <div ref={scrimRef} aria-hidden="true" data-testid="workout-drawer-scrim" className="fixed inset-0 z-[46] bg-black opacity-0" style={{ visibility: 'hidden' }} />
      <div
        ref={sheetRef}
        data-workout-drawer={isOpen ? 'open' : 'minimised'}
        className="fixed inset-x-0 top-[var(--gs-drawer-top)] z-[47] h-[calc(100dvh-var(--gs-drawer-top))] after:absolute after:inset-x-0 after:top-full after:h-20 after:bg-background"
      >
        {/*
          The sheet's own surface, with its edge and shadow. It is also what the minimised bar rests on: the bar is only
          a tint over this same shape, so when the tint fades the bar has become the sheet, with nothing swapped.
        */}
        <div aria-hidden="true" className="absolute inset-0 rounded-t-2xl bg-background shadow-[0_-1px_0_var(--gs-border),0_-6px_24px_rgb(0_0_0/0.3)]" />
        <div
          ref={contentRef}
          aria-hidden={!isOpen}
          {...inertWhen(!isOpen)}
          // Inside the sheet nothing keeps room for the status bar: the sheet itself rests below it. Everything in the
          // workout that measures from `--gs-safe-top` (the toolbar, the water reminder) so measures from the sheet's top edge.
          className="absolute inset-0 isolate overflow-hidden rounded-t-2xl [--gs-safe-top:0px]"
        >
          <div
            ref={scrollerRef}
            data-workout-scroller
            className="h-full overflow-y-auto overscroll-y-none pb-[calc(var(--gs-rest-banner-height,0px)+env(safe-area-inset-bottom))]"
          >
            {/* Always a little taller than the screen, so the list owns every scroll and none leaks to the page under it. */}
            <div className="min-h-[calc(100%+1px)]">
              <WorkoutPresentationContext.Provider value="drawer">{children}</WorkoutPresentationContext.Provider>
            </div>
          </div>
        </div>
        <div ref={faceRef} aria-hidden={isOpen} {...inertWhen(isOpen)} {...{ [BAR_ATTRIBUTE]: '' }} className="absolute inset-x-0 top-0 touch-none">
          <div ref={barRef} className="relative">
            {isDue && (
              <span {...handoffPart('fade')} className="pointer-events-none absolute inset-0">
                <DueGlow />
              </span>
            )}
            <WorkoutBarFace status={status} rest={rest} isDue={isDue} />
          </div>
          <RestOverAnnouncement isDue={isDue} />
        </div>
        {/* The rest countdown is the sheet's bottom edge: it leaves the screen with the sheet and comes back up with it. */}
        {rest && (
          <div aria-hidden={!isOpen} {...inertWhen(!isOpen)}>
            <RestTimerBanner state={rest} onAdjust={adjust} onSkip={skip} placement="sheet" isOnScreen={isOpen} />
          </div>
        )}
      </div>
    </>
  )
}

interface WorkoutDrawerProps {
  /** The open workout, as the app shell knows it. Nothing renders without one. */
  status: WorkoutStatus | null | undefined
  /** True when the workout was already open when the app loaded: the drawer then appears in place, without moving. */
  isRestored?: boolean
  /** The workout screen. It stays mounted while the drawer is minimised, so fields, scroll position and timers survive. */
  children: ReactNode
}

/**
 * The phone's running workout: a full-height sheet over the app. On the workout address it is open; on every
 * other page it is pulled down until only its top edge, the bar, shows above the tab bar. Tap or drag to move it.
 */
export function WorkoutDrawer({ status, isRestored = false, children }: WorkoutDrawerProps) {
  const { pathname } = useLocation()
  if (!isWorkoutDrawerShown(pathname, status)) return null
  return (
    <Drawer status={status} isOpen={pathname === WORKOUT_PATH} isRestored={isRestored}>
      {children}
    </Drawer>
  )
}
