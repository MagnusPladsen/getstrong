import { render, screen } from '@testing-library/react'
import { ExerciseFigure } from './ExerciseFigure'

const SQUAT_FILE = /^\/exercise-figures\/Barbell_Squat\.svg\?v=[0-9a-f]{8}$/

describe('ExerciseFigure', () => {
  test('should show the figure with a line that explains the muscle colours', () => {
    render(<ExerciseFigure exerciseId="Barbell_Squat" name="Barbell Squat" />)

    expect(screen.getByRole('img', { name: 'Barbell Squat: start and end position' })).toHaveAttribute('src', expect.stringMatching(SQUAT_FILE))
    expect(screen.getByText('Strong colour: primary muscles. Faint: secondary.')).toBeInTheDocument()
  })

  test('should explain the bold outline when the figure picks out the parts that move', () => {
    render(<ExerciseFigure exerciseId="Barbell_Squat" name="Barbell Squat" />)

    expect(screen.getByText('Slightly stronger outline: the part that moves.')).toBeInTheDocument()
  })

  test('should leave that line out for a hold, where nothing is picked out', () => {
    render(<ExerciseFigure exerciseId="Plank" name="Plank" />)

    expect(screen.queryByText('Slightly stronger outline: the part that moves.')).not.toBeInTheDocument()
    expect(screen.getByText('Strong colour: primary muscles. Faint: secondary.')).toBeInTheDocument()
  })

  test('should show a standing figure as one picture of two square tiles, its room kept before the file loads', () => {
    const { container } = render(<ExerciseFigure exerciseId="Barbell_Squat" name="Barbell Squat" />)

    expect(container.querySelectorAll('img')).toHaveLength(1)
    expect(container.querySelector('img')?.parentElement).toHaveStyle({ aspectRatio: '400 / 200' })
  })

  test('should stack the start above the end at full width for a person who lies down', () => {
    const { container } = render(<ExerciseFigure exerciseId="Superman" name="Superman" />)
    const [start, end] = [...container.querySelectorAll('img')]

    expect(start.parentElement).toHaveStyle({ aspectRatio: '200 / 100' })
    expect(end.parentElement).toHaveStyle({ aspectRatio: '200 / 100' })
    expect(start).toHaveStyle({ top: '0%', height: '200%', width: '100%' })
    expect(end).toHaveStyle({ top: '-100%', height: '200%', width: '100%' })
    expect(start).toHaveAccessibleName('Superman: start and end position')
    expect(start.compareDocumentPosition(screen.getByText('Start')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(end.compareDocumentPosition(screen.getByText('Start')) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
  })
})
