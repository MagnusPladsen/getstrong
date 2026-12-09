import Dexie, { type EntityTable, type Transaction } from 'dexie'
import { installChangeTracking, type OutboxEntry } from '@/sync/change-tracker'
import { DEFAULT_TEMPLATES, defaultTemplateId } from '@/exercises/default-templates'
import type {
  Exercise,
  JournalEntry,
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
  journal!: EntityTable<JournalEntry, 'date'>
  outbox!: Dexie.Table<OutboxEntry, [string, string]>
  syncState!: EntityTable<Setting, 'key'>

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
    this.version(2).stores({ journal: 'date' })
    this.version(3).stores({ outbox: '[tableName+recordKey], at', syncState: 'key' })
    this.version(4).upgrade(moveDefaultTemplatesToSharedIds)
    installChangeTracking(this)
  }
}

const DEFAULT_TEMPLATE_NAMES = new Set(DEFAULT_TEMPLATES.map((template) => template.name))

/** Re-keys active default templates seeded with random ids, so devices share them through sync. */
async function moveDefaultTemplatesToSharedIds(transaction: Transaction): Promise<void> {
  const templates = transaction.table<Template, string>('templates')
  const defaults = await templates.filter((template) => template.isDefault && !template.archived && DEFAULT_TEMPLATE_NAMES.has(template.name)).toArray()
  for (const template of defaults) {
    const sharedId = defaultTemplateId(template.name)
    if (template.id === sharedId || (await templates.get(sharedId))) continue
    await templates.put({ ...template, id: sharedId })
    await templates.delete(template.id)
    await transaction
      .table<Session, string>('sessions')
      .filter((session) => session.templateId === template.id)
      .modify({ templateId: sharedId })
  }
}

export function createDb(name = 'getstrong'): GetStrongDb {
  return new GetStrongDb(name)
}

export const db = createDb()

export function newId(): string {
  return crypto.randomUUID()
}
