import { createDb, newId, type GetStrongDb } from '@/db/db'
import type { Session, SessionExercise } from '@/db/types'
import {
  getStickyNote,
  setExerciseNote,
  setSessionComment,
  setStickyNote,
} from './notes-repo'

let db: GetStrongDb

function makeSession(): Session {
  return { id: newId(), name: 'Push', startedAt: 1, comment: '' }
}

function makeSessionExercise(sessionId: string, exerciseId: string): SessionExercise {
  return { id: newId(), sessionId, exerciseId, order: 0, note: '' }
}

beforeEach(() => {
  db = createDb(`notes-repo-${crypto.randomUUID()}`)
})

afterEach(() => {
  db.close()
})

test('a sticky note set in one session is returned for the same exercise in a later session', async () => {
  await setStickyNote(db, 'bench', 'elbows in')
  const laterSession = makeSession()
  await db.sessions.add(laterSession)
  expect(await getStickyNote(db, 'bench')).toBe('elbows in')
  expect(await getStickyNote(db, 'squat')).toBe('')
})

test('updating a sticky note replaces its text', async () => {
  await setStickyNote(db, 'bench', 'elbows in')
  await setStickyNote(db, 'bench', 'chest up')
  expect(await getStickyNote(db, 'bench')).toBe('chest up')
  expect(await db.stickyNotes.count()).toBe(1)
})

test('clearing a sticky note with blank text removes the row', async () => {
  await setStickyNote(db, 'bench', 'elbows in')
  await setStickyNote(db, 'bench', '   ')
  expect(await db.stickyNotes.get('bench')).toBeUndefined()
  expect(await getStickyNote(db, 'bench')).toBe('')
})

test('sticky notes keep text as typed', async () => {
  await setStickyNote(db, 'bench', '  elbows in ')
  expect(await getStickyNote(db, 'bench')).toBe('  elbows in ')
})

test('an exercise note stays with its own session exercise', async () => {
  const first = makeSessionExercise('s1', 'bench')
  const second = makeSessionExercise('s2', 'bench')
  await db.sessionExercises.bulkAdd([first, second])
  await setExerciseNote(db, first.id, 'felt heavy')
  expect((await db.sessionExercises.get(first.id))?.note).toBe('felt heavy')
  expect((await db.sessionExercises.get(second.id))?.note).toBe('')
})

test('setting a note on a missing session exercise throws', async () => {
  await expect(setExerciseNote(db, 'missing', 'x')).rejects.toThrow('Session exercise not found')
})

test('a session comment is saved', async () => {
  const session = makeSession()
  await db.sessions.add(session)
  await setSessionComment(db, session.id, 'great session')
  expect((await db.sessions.get(session.id))?.comment).toBe('great session')
})

test('setting a comment on a missing session throws', async () => {
  await expect(setSessionComment(db, 'missing', 'x')).rejects.toThrow('Session not found')
})
