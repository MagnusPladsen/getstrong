import type { SetEntry } from '@/db/types'
import { buildSetBadges } from './set-kind'

function makeSet(kind?: SetEntry['kind']): SetEntry {
  return { id: 'x', sessionId: 's', sessionExerciseId: 'se', exerciseId: 'e', order: 0, done: false, kind }
}

test('should number working sets and letter the others', () => {
  const sets = [makeSet('warmup'), makeSet(), makeSet(), makeSet('drop'), makeSet('failure')]
  expect(buildSetBadges(sets)).toEqual(['W', '1', '2', 'D', 'F'])
})
