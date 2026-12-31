import { createContext, useContext } from 'react'

/**
 * How the workout screen is shown:
 * - `page`: it is the Workout tab's page (wide screens, and anywhere outside the app shell),
 * - `drawer`: it is inside the phone's workout drawer,
 * - `start-only`: the phone's Workout tab, where a running workout lives in the drawer and the page only offers to start one.
 */
export type WorkoutPresentation = 'page' | 'drawer' | 'start-only'

export const WorkoutPresentationContext = createContext<WorkoutPresentation>('page')

export function useWorkoutPresentation(): WorkoutPresentation {
  return useContext(WorkoutPresentationContext)
}
