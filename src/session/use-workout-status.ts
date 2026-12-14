import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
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
  return { sessionId: session.id, name: session.name, startedAt: session.startedAt, doneSets: sets.filter((set) => set.done).length, totalSets: sets.length }
}

/** The open workout's name, start time and set progress, or null when none is open. Undefined while loading. */
export function useWorkoutStatus(): WorkoutStatus | null | undefined {
  return useLiveQuery(loadWorkoutStatus, [])
}
