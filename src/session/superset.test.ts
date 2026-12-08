import type { SessionExercise } from '@/db/types'
import { canLinkWithNext, dropLoneSupersets, isLastInSuperset, leaveEntrySuperset, linkEntryWithNext } from './superset'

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

describe('template superset entries', () => {
  const entries: { exerciseId: string; supersetId?: string }[] = [{ exerciseId: 'a' }, { exerciseId: 'b' }, { exerciseId: 'c' }]

  it('should give an entry and the next one the same superset', () => {
    const linked = linkEntryWithNext(entries, 0, () => 'x')
    expect(linked.map((entry) => entry.supersetId)).toEqual(['x', 'x', undefined])
  })

  it('should dissolve a superset left with one entry', () => {
    const linked = linkEntryWithNext(entries, 0, () => 'x')
    expect(leaveEntrySuperset(linked, 1).every((entry) => entry.supersetId === undefined)).toBe(true)
  })

  it('should clear the superset of an entry whose partner was removed', () => {
    expect(dropLoneSupersets<{ supersetId?: string }>([{ supersetId: 'x' }, {}])[0].supersetId).toBeUndefined()
  })
})
