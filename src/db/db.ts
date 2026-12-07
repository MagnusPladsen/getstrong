import Dexie, { type EntityTable } from 'dexie'
import type {
  Exercise,
  Session,
  SessionExercise,
  SetEntry,
  Setting,
  StickyNote,
  Template,
} from './types'

export class GetStrongDb extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>
  templates!: EntityTable<Template, 'id'>
  sessions!: EntityTable<Session, 'id'>
  sessionExercises!: EntityTable<SessionExercise, 'id'>
  sets!: EntityTable<SetEntry, 'id'>
  stickyNotes!: EntityTable<StickyNote, 'exerciseId'>
  settings!: EntityTable<Setting, 'key'>

  constructor(name: string) {
    super(name)
    this.version(1).stores({
      exercises: 'id, name, group, isCustom, archived',
      templates: 'id, name, archived',
      sessions: 'id, startedAt, endedAt',
      sessionExercises: 'id, sessionId, exerciseId, [sessionId+order]',
      sets: 'id, sessionId, sessionExerciseId, exerciseId, [sessionExerciseId+order]',
      stickyNotes: 'exerciseId',
      settings: 'key',
    })
  }
}

export function createDb(name = 'getstrong'): GetStrongDb {
  return new GetStrongDb(name)
}

export const db = createDb()

export function newId(): string {
  return crypto.randomUUID()
}
