import { render } from '@testing-library/react'
import { ExerciseThumb } from './ExerciseThumb'

describe('ExerciseThumb', () => {
  it('should show the photo when the exercise has a thumbnail', () => {
    const { container } = render(<ExerciseThumb exerciseId="Barbell_Squat" name="Back Squat" />)
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/exercise-thumbs/Barbell_Squat.jpg')
  })

  it('should draw a body figure when there is no photo but muscles are known', () => {
    const { container } = render(<ExerciseThumb exerciseId="custom-id" name="Zercher Squat" muscles={['quadriceps']} />)
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('should show the first letter when there is no photo and no muscles', () => {
    const { container } = render(<ExerciseThumb exerciseId="custom-id" name="zercher squat" />)
    expect(container.textContent).toBe('Z')
  })
})
