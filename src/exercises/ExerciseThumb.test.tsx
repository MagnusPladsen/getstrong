import { fireEvent, render } from '@testing-library/react'
import { THEME_STORAGE_KEY } from '@/theme/apply-theme'
import { ExerciseThumb } from './ExerciseThumb'
import { FIGURE_GREYS } from './figure-colors'

/** A seeded exercise with a how-to figure and no photo. */
const NO_PHOTO = 'gs_Band_Curl'

afterEach(() => localStorage.clear())

describe('ExerciseThumb', () => {
  it('should show the photo when the exercise has a thumbnail', () => {
    const { container } = render(<ExerciseThumb exerciseId="Barbell_Squat" name="Back Squat" />)
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/exercise-thumbs/Barbell_Squat.jpg')
  })

  it('should show the how-to figure, cropped to the end pose, when there is no photo', () => {
    const { container } = render(<ExerciseThumb exerciseId={NO_PHOTO} name="Band Curl" muscles={['biceps']} />)
    const image = container.querySelector('img')

    expect(image?.getAttribute('src')).toMatch(/^\/exercise-figures\/gs_Band_Curl\.svg\?v=/)
    const [width, height] = (image?.parentElement?.style.aspectRatio ?? '').split(' / ')
    expect(width).toBe(height)
    // The end pose is the right half of the file: the picture is pulled left by more than its own width.
    expect(Number.parseFloat(image?.style.left ?? '0')).toBeLessThan(-100)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('should put the figure on the tile colour of its set, dark or light', () => {
    const dark = render(<ExerciseThumb exerciseId={NO_PHOTO} name="Band Curl" />)
    expect(dark.container.firstElementChild).toHaveStyle({ backgroundColor: FIGURE_GREYS.dark.tile })
    dark.unmount()

    localStorage.setItem(THEME_STORAGE_KEY, 'sage-light')
    const light = render(<ExerciseThumb exerciseId={NO_PHOTO} name="Band Curl" />)
    expect(light.container.firstElementChild).toHaveStyle({ backgroundColor: FIGURE_GREYS.light.tile })
  })

  it('should show the how-to figure when the photo fails to load', () => {
    const { container } = render(<ExerciseThumb exerciseId="Barbell_Squat" name="Back Squat" />)

    fireEvent.error(container.querySelector('img')!)

    expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^\/exercise-figures\/Barbell_Squat\.svg\?v=/)
  })

  it('should draw a body figure when there is no photo and no how-to figure but muscles are known', () => {
    const { container } = render(<ExerciseThumb exerciseId="custom-id" name="Zercher Squat" muscles={['quadriceps']} />)
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('should show the first letter when there is no photo, no figure and no muscles', () => {
    const { container } = render(<ExerciseThumb exerciseId="custom-id" name="zercher squat" />)
    expect(container.textContent).toBe('Z')
  })
})
