import type { WorkoutStatus } from '@/session/use-workout-status'

/**
 * A sheet must never cover a workout in progress or the summary right after it.
 * While the workout is still loading (undefined) nothing shows either: Home may be about to jump to it.
 */
export function isFirstRunBlocked(pathname: string, workoutStatus: WorkoutStatus | null | undefined): boolean {
  if (workoutStatus === undefined) return true
  if (pathname.startsWith('/done/')) return true
  return pathname === '/workout' && workoutStatus !== null
}
