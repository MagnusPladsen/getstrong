import type { Session, Template } from '@/db/types'
import { pickQuickTemplates } from './home-data'

function template(id: string, isDefault = false): Template {
  return { id, name: id, isDefault, archived: false, exercises: [], updatedAt: 1 }
}

function finished(templateId: string | undefined, startedAt: number): Session {
  return { id: crypto.randomUUID(), name: templateId ?? 'Workout', startedAt, endedAt: startedAt + 1, comment: '', templateId }
}

const QUICK_COUNT = 3

describe('pickQuickTemplates', () => {
  it('should leave out the template of the latest workout and put the one used longest ago first', () => {
    const templates = ['push', 'pull', 'legs'].map((id) => template(id))
    const sessions = [finished('push', 1), finished('pull', 2), finished('legs', 3)]
    expect(pickQuickTemplates(templates, sessions, QUICK_COUNT).map((entry) => entry.id)).toEqual(['push', 'pull'])
  })

  it('should top up with start suggestions when few templates were used', () => {
    const templates = [template('built-in-a', true), template('built-in-b', true), template('mine')]
    expect(pickQuickTemplates(templates, [finished('built-in-b', 1)], QUICK_COUNT).map((entry) => entry.id)).toEqual(['mine', 'built-in-a'])
  })

  it('should keep every template when the latest workout had none', () => {
    const templates = ['push', 'pull'].map((id) => template(id))
    const sessions = [finished('push', 1), finished('pull', 2), finished(undefined, 3)]
    expect(pickQuickTemplates(templates, sessions, QUICK_COUNT).map((entry) => entry.id)).toEqual(['push', 'pull'])
  })

  it('should skip archived templates', () => {
    const archived = { ...template('old'), archived: true }
    expect(pickQuickTemplates([archived, template('mine')], [], QUICK_COUNT).map((entry) => entry.id)).toEqual(['mine'])
  })
})
