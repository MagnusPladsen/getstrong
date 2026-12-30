import { render, screen } from '@testing-library/react'
import { ExerciseFigure } from './ExerciseFigure'

describe('ExerciseFigure', () => {
  test('should show the figure with a line that explains the muscle colours', () => {
    render(<ExerciseFigure exerciseId="Barbell_Squat" name="Barbell Squat" />)

    expect(screen.getByRole('img', { name: 'Barbell Squat: start and end position' })).toHaveAttribute('src', '/exercise-figures/Barbell_Squat.svg')
    expect(screen.getByText('Strong colour: primary muscles. Faint: secondary.')).toBeInTheDocument()
  })
})
