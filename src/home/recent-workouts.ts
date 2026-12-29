import type { GetStrongDb } from '@/db/db'
import type { Session } from '@/db/types'
import { calculateVolumeKg, getSessionDetail } from '@/session/session-repo'

export interface RecentWorkout {
  session: Session
  durationMs: number
  volumeKg: number
  /** Exercise names in the order they were done. */
  exerciseNames: string[]
}

/** The latest finished workouts, newest first, with what the Last workout card and the repeat list show. */
export async function listRecentWorkouts(db: GetStrongDb, count: number): Promise<RecentWorkout[]> {
  const finished = (await db.sessions.toArray()).filter((session) => session.endedAt !== undefined)
  const latest = finished.sort((first, second) => second.startedAt - first.startedAt).slice(0, count)
  const details = await Promise.all(latest.map((session) => getSessionDetail(db, session.id)))
  return details.map(({ session, exercises }) => ({
    session,
    durationMs: (session.endedAt ?? session.startedAt) - session.startedAt,
    volumeKg: calculateVolumeKg(exercises),
    exerciseNames: exercises.map((entry) => entry.exercise.name),
  }))
}
