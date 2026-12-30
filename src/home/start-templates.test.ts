import type { Session, Template } from '@/db/types'
import { orderStartTemplates } from './start-templates'

function template(id: string, isDefault: boolean): Template {
  return { id, name: id, isDefault, archived: false, exercises: [], updatedAt: 1 }
}

function sessionFrom(templateId: string, startedAt: number): Session {
  return { id: crypto.randomUUID(), name: templateId, startedAt, endedAt: startedAt + 1, comment: '', templateId }
}

const builtIns = ['a', 'b', 'c'].map((id) => template(id, true))
const idsOf = (templates: Template[]) => templates.map((entry) => entry.id)

describe('orderStartTemplates', () => {
  it('should put the templates the person made before the built-in ones', () => {
    const own = [template('mine-1', false), template('mine-2', false)]
    expect(idsOf(orderStartTemplates([...builtIns, ...own], []))).toEqual(['mine-1', 'mine-2', 'a', 'b', 'c'])
  })

  it('should put the most recently used template first in each group', () => {
    const own = [template('mine-1', false), template('mine-2', false)]
    const sessions = [sessionFrom('c', 5), sessionFrom('b', 9), sessionFrom('mine-2', 3), sessionFrom('c', 1)]
    expect(idsOf(orderStartTemplates([...builtIns, ...own], sessions))).toEqual(['mine-2', 'mine-1', 'b', 'c', 'a'])
  })

  it('should leave out archived templates', () => {
    const archived = { ...template('old', false), archived: true }
    expect(idsOf(orderStartTemplates([archived, ...builtIns], []))).toEqual(['a', 'b', 'c'])
  })
})
