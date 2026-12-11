import { render, screen } from '@testing-library/react'
import type { Exercise } from '@/db/types'
import { ProgressionHint } from './ProgressionHint'

const bench = { id: 'bench', name: 'Bench', setType: 'weight_reps' } as Exercise

test('should explain holding the weight when the last sets were at your limit', () => {
  render(<ProgressionHint suggestion={{ kind: 'stay', weightKg: 60, lastReps: [12, 12, 12], isAtLimit: true }} exercise={bench} sessionExerciseId="se" unit="kg" />)
  expect(screen.getByRole('note')).toHaveTextContent('You hit 12, 12, 12 at 60 kg, but at your limit. Stay there until it feels easier.')
})
