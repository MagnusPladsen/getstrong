import type { GetStrongDb } from '@/db/db'
import type { Session, SessionExercise } from '@/db/types'
import { onLaunchCacheReset } from '@/lib/launch-cache'

/** One finished workout, as little of it as the suggestions need. */
export interface PastSession {
  /** Empty when the workout only had the name every new workout gets. */
  name: string
  templateId?: string
  startedAt: number
  /** In the order they were done, each exercise once. */
  exerciseIds: string[]
}

/** Finished workouts, newest first. */
export interface HistorySummary {
  sessions: PastSession[]
}

export const EMPTY_HISTORY: HistorySummary = { sessions: [] }

/** Older workouts say little about today's habits and are left out. */
export const HISTORY_LIMIT = 150

/** The name a workout gets when it is started empty, in every language: it says nothing about what was trained. */
const GENERIC_NAMES: ReadonlySet<string> = new Set(['workout', 'økt', 'trening'])

function meaningfulName(name: string): string {
  const trimmed = name.trim()
  return GENERIC_NAMES.has(trimmed.toLowerCase()) ? '' : trimmed
}

/** A workout or template name as the suggestions compare it, or undefined for the generic one. */
export function comparableName(name: string | undefined): string | undefined {
  return (name && meaningfulName(name)) || undefined
}

function newestFinished(allSessions: Session[], limit: number): Session[] {
  return allSessions
    .filter((session) => session.endedAt !== undefined)
    .sort((first, second) => second.startedAt - first.startedAt)
    .slice(0, limit)
}

function summarise(finished: Session[], rows: SessionExercise[]): HistorySummary {
  const bySession = new Map<string, SessionExercise[]>(finished.map((session) => [session.id, []]))
  for (const row of rows) bySession.get(row.sessionId)?.push(row)
  const sessions = finished.flatMap((session) => {
    const ordered = (bySession.get(session.id) ?? []).sort((first, second) => first.order - second.order)
    const exerciseIds = [...new Set(ordered.map((row) => row.exerciseId))]
    if (exerciseIds.length === 0) return []
    return [{ name: meaningfulName(session.name), templateId: session.templateId, startedAt: session.startedAt, exerciseIds }]
  })
  return { sessions }
}

/**
 * Reads the finished workouts once: the sessions table and the exercise rows, each in one request, no sets.
 * A finished workout only keeps exercises that had a logged set or a note, so the rows are what was trained.
 */
export async function loadHistorySummary(db: GetStrongDb, limit = HISTORY_LIMIT): Promise<HistorySummary> {
  const [allSessions, rows] = await Promise.all([db.sessions.toArray(), db.sessionExercises.toArray()])
  return summarise(newestFinished(allSessions, limit), rows)
}

let remembered: { db: GetStrongDb; signature: string; summary: Promise<HistorySummary> } | undefined
onLaunchCacheReset(() => (remembered = undefined))

/**
 * The same summary, kept for the launch. The exercise rows are the slow read (about 40 ms for 250 workouts),
 * and they only matter again once another workout is finished, deleted or re-dated: the short sessions table
 * tells. So the picker pays for the rows once, not every time it opens during a workout.
 * Exercises added to an old workout in History show up after the next finished workout or the next launch.
 */
export async function loadHistorySummaryOnce(db: GetStrongDb): Promise<HistorySummary> {
  const finished = newestFinished(await db.sessions.toArray(), HISTORY_LIMIT)
  const signature = finished.map((session) => `${session.id}:${session.startedAt}:${session.endedAt}`).join('|')
  if (remembered?.db === db && remembered.signature === signature) return remembered.summary
  const summary = db.sessionExercises.toArray().then((rows) => summarise(finished, rows))
  remembered = { db, signature, summary }
  summary.catch(() => (remembered = undefined))
  return summary
}
