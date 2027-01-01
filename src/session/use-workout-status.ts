import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { workoutDisplayName } from '@/templates/template-display-name'
import { getActiveSession, isWorkingSet } from './session-repo'

export interface WorkoutStatus {
  sessionId: string
  name: string
  startedAt: number
  doneSets: number
  totalSets: number
}

async function loadWorkoutStatus(): Promise<WorkoutStatus | null> {
  const session = await getActiveSession(db)
  if (!session) return null
  const sets = (await db.sets.where('sessionId').equals(session.id).toArray()).filter(isWorkingSet)
  return { sessionId: session.id, name: workoutDisplayName(session), startedAt: session.startedAt, doneSets: sets.filter((set) => set.done).length, totalSets: sets.length }
}

/** The workout page and its own finish screen already show the workout, so the bar would only repeat it there. */
export function isWorkoutBarShown(pathname: string, status: WorkoutStatus | null | undefined): status is WorkoutStatus {
  return !!status && pathname !== '/workout' && pathname !== `/done/${status.sessionId}`
}

/** True where the phone's workout drawer is on screen: a workout is open and this is not its own finish screen, which already shows it. */
export function isWorkoutDrawerShown(pathname: string, status: WorkoutStatus | null | undefined): status is WorkoutStatus {
  return !!status && pathname !== `/done/${status.sessionId}`
}

/** The open workout's name, start time and set progress, or null when none is open. Undefined while loading. */
export function useWorkoutStatus(): WorkoutStatus | null | undefined {
  return useLiveQuery(loadWorkoutStatus, [])
}
