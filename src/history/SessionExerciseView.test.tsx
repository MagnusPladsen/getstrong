import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import type { Exercise, SessionExercise, SetEntry } from '@/db/types'
import { SessionExerciseView } from './SessionExerciseView'

const benchPress: Exercise = {
  id: 'Barbell_Bench_Press_-_Medium_Grip',
  name: 'Barbell Bench Press',
  group: 'chest',
  equipment: 'barbell',
  primaryMuscles: ['chest'],
  secondaryMuscles: ['shoulders', 'triceps'],
  instructions: ['Lie back on a flat bench.', 'Lower the bar to your chest.'],
  setType: 'weight_reps',
  isCustom: false,
  archived: false,
}
/** A person's own exercise without steps: there is nothing to show about how it is done. */
const sledPush: Exercise = { ...benchPress, id: 'sled-push', name: 'Garage Sled Push', instructions: [], isCustom: true }

function renderCard(exercise: Exercise) {
  const sessionExercise: SessionExercise = { id: 'se1', sessionId: 's1', exerciseId: exercise.id, order: 0, note: '' }
  const sets: SetEntry[] = [{ id: 'set1', sessionId: 's1', sessionExerciseId: 'se1', exerciseId: exercise.id, order: 0, weightKg: 60, reps: 8, done: true }]
  return render(
    <MemoryRouter>
      <SessionExerciseView sessionExercise={sessionExercise} exercise={exercise} sets={sets} unit="kg" showRpe={false} />
    </MemoryRouter>,
  )
}

test('should make the picture the how-to button, as in other lists, with no separate How to chip', async () => {
  renderCard(benchPress)
  const card = screen.getByRole('region', { name: 'Barbell Bench Press' })
  const howTo = within(card).getByRole('button', { name: 'How to do Barbell Bench Press' })
  expect(howTo).not.toHaveTextContent('How to')
  expect(within(card).getAllByRole('button')).toHaveLength(1)
  expect(within(card).getByRole('link', { name: 'Barbell Bench Press' })).toHaveAttribute('href', `/exercises/${benchPress.id}`)

  await userEvent.setup().click(howTo)
  expect(within(screen.getByRole('dialog', { name: 'Barbell Bench Press' })).getByRole('tab', { name: 'How to do it' })).toHaveAttribute('aria-selected', 'true')
})

test('should show a plain picture when there is nothing to show about the exercise', () => {
  renderCard(sledPush)
  const card = screen.getByRole('region', { name: 'Garage Sled Push' })
  expect(within(card).queryByRole('button')).not.toBeInTheDocument()
  expect(within(card).getByRole('link', { name: 'Garage Sled Push' })).toBeInTheDocument()
})
