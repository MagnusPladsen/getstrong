import type { Session, Template } from '@/db/types'
import { pickStartTemplates } from './start-templates'

function template(id: string, isDefault: boolean): Template {
  return { id, name: id, isDefault, archived: false, exercises: [], updatedAt: 1 }
}

function sessionFrom(templateId: string): Session {
  return { id: crypto.randomUUID(), name: templateId, startedAt: 1, endedAt: 2, comment: '', templateId }
}

const builtIns = ['a', 'b', 'c', 'd', 'e'].map((id) => template(id, true))

describe('pickStartTemplates', () => {
  it('should keep every template the person made', () => {
    const own = [template('mine-1', false), template('mine-2', false)]
    expect(pickStartTemplates([...builtIns, ...own], []).slice(0, 2).map((entry) => entry.id)).toEqual(['mine-1', 'mine-2'])
  })

  it('should add the three most used built-in templates', () => {
    const sessions = [sessionFrom('d'), sessionFrom('d'), sessionFrom('b'), sessionFrom('e')]
    expect(pickStartTemplates(builtIns, sessions).map((entry) => entry.id)).toEqual(['d', 'b', 'e'])
  })

  it('should fall back to the first built-in templates before any are used', () => {
    expect(pickStartTemplates(builtIns, []).map((entry) => entry.id)).toEqual(['a', 'b', 'c'])
  })
})
