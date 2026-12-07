import type { GetStrongDb } from '@/db/db'

export async function setExerciseNote(
  db: GetStrongDb,
  sessionExerciseId: string,
  text: string,
): Promise<void> {
  const updatedCount = await db.sessionExercises.update(sessionExerciseId, { note: text })
  if (updatedCount === 0) throw new Error('Session exercise not found')
}

export async function setSessionComment(
  db: GetStrongDb,
  sessionId: string,
  text: string,
): Promise<void> {
  const updatedCount = await db.sessions.update(sessionId, { comment: text })
  if (updatedCount === 0) throw new Error('Session not found')
}

export async function getStickyNote(db: GetStrongDb, exerciseId: string): Promise<string> {
  return (await db.stickyNotes.get(exerciseId))?.text ?? ''
}

export async function setStickyNote(
  db: GetStrongDb,
  exerciseId: string,
  text: string,
): Promise<void> {
  if (text.trim() === '') {
    await db.stickyNotes.delete(exerciseId)
    return
  }
  await db.stickyNotes.put({ exerciseId, text, updatedAt: Date.now() })
}
