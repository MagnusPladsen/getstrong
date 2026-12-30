import { en } from '@/i18n/messages/en'
import { reasonText } from './reason-text'
import type { SuggestReason } from './suggest'

test.each<[SuggestReason, string]>([
  [{ key: 'usuallyWith', name: 'Bench Press' }, 'Often with Bench Press'],
  [{ key: 'usuallyAfter', name: 'Bench Press' }, 'Often after Bench Press'],
  [{ key: 'lastTime', name: 'Push day' }, 'In your last Push day'],
  [{ key: 'startOf', name: 'Push day' }, 'First in your Push day'],
  [{ key: 'oftenIn', name: 'Push day' }, 'Often in your Push day'],
  [{ key: 'missing', muscle: 'triceps' }, 'Triceps: not in this workout yet'],
  [{ key: 'another', muscle: 'quadriceps' }, 'Quads: a different movement'],
  [{ key: 'staple', muscle: 'core' }, 'Core: a common choice'],
  [{ key: 'sameMuscle', muscle: 'back' }, 'Same muscles · Back'],
  [{ key: 'sameMoveWith', equipment: 'dumbbell' }, 'Same movement · Dumbbell'],
  [{ key: 'closeWith', equipment: 'body only' }, 'Similar movement · Bodyweight'],
  [{ key: 'balancePress' }, 'Balances your pressing'],
  [{ key: 'goodStart' }, 'A good first exercise'],
  [{ key: 'alsoCardio' }, 'Also cardio'],
])('should word %j as %j', (reason, text) => {
  expect(reasonText(reason, 'workout')).toBe(text)
})

test('should name the template when a muscle is missing from one', () => {
  expect(reasonText({ key: 'missing', muscle: 'triceps' }, 'template')).toBe('Triceps: not in this template yet')
})

test('should have a text for every reason without a parameter', () => {
  const keys: SuggestReason['key'][] = ['balancePress', 'balancePull', 'usualStart', 'goodStart', 'oftenDo', 'finisher', 'sameMove', 'close', 'alsoCardio']
  for (const key of keys) expect(en.session.suggest.reasons[key]).toBeTruthy()
})
