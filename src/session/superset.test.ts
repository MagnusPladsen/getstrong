import type { SessionExercise } from '@/db/types'
import { canLinkWithNext, isLastInSuperset } from './superset'

function row(id: string, supersetId?: string): SessionExercise {
  return { id, sessionId: 's', exerciseId: id, order: 0, note: '', supersetId }
}

describe('isLastInSuperset', () => {
  it('should rest after an exercise that is not in a superset', () => {
    expect(isLastInSuperset([row('a'), row('b')], 'a')).toBe(true)
  })

  it('should skip rest after the first exercise of a superset', () => {
    expect(isLastInSuperset([row('a', 'x'), row('b', 'x')], 'a')).toBe(false)
  })

  it('should rest after the last exercise of a superset', () => {
    expect(isLastInSuperset([row('a', 'x'), row('b', 'x')], 'b')).toBe(true)
  })
})

describe('canLinkWithNext', () => {
  it('should not link the last exercise', () => {
    expect(canLinkWithNext([row('a'), row('b')], 'b')).toBe(false)
  })

  it('should not link exercises already in the same superset', () => {
    expect(canLinkWithNext([row('a', 'x'), row('b', 'x')], 'a')).toBe(false)
  })

  it('should link an exercise to the next one', () => {
    expect(canLinkWithNext([row('a'), row('b')], 'a')).toBe(true)
  })
})
