import { render, screen } from '@testing-library/react'
import { ExerciseFigure } from './ExerciseFigure'

describe('ExerciseFigure', () => {
  test('should show the figure with a line that explains the muscle colours', () => {
    render(<ExerciseFigure exerciseId="Barbell_Squat" name="Barbell Squat" />)

    expect(screen.getByRole('img', { name: 'Barbell Squat: start and end position' })).toHaveAttribute('src', '/exercise-figures/Barbell_Squat.svg')
    expect(screen.getByText('Strong colour: primary muscles. Faint: secondary.')).toBeInTheDocument()
  })

  test('should explain the bold outline when the figure picks out the parts that move', () => {
    render(<ExerciseFigure exerciseId="Barbell_Squat" name="Barbell Squat" />)

    expect(screen.getByText('Bold outline: the part that moves.')).toBeInTheDocument()
  })

  test('should leave that line out for a hold, where nothing is picked out', () => {
    render(<ExerciseFigure exerciseId="Plank" name="Plank" />)

    expect(screen.queryByText('Bold outline: the part that moves.')).not.toBeInTheDocument()
    expect(screen.getByText('Strong colour: primary muscles. Faint: secondary.')).toBeInTheDocument()
  })
})
