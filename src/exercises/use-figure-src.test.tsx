import { render, waitFor } from '@testing-library/react'
import { THEME_STORAGE_KEY } from '@/theme/apply-theme'
import { THEMES } from '@/theme/themes'
import { muscleColors } from './figure-colors'
import { FigureImage } from './FigureImage'
import { clearPaintedFigures } from './use-figure-src'

const FILE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200"><style>.p{fill:#a3e635}</style><path class="p"/></svg>'
let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  clearPaintedFigures()
  fetchMock = vi.fn(() => Promise.resolve(new Response(FILE)))
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

const shown = (container: HTMLElement) => decodeURIComponent(container.querySelector('img')?.getAttribute('src') ?? '')

test('should show the file as built in the default theme, without reading it', () => {
  const { container } = render(<FigureImage exerciseId="Barbell_Squat" />)

  expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^\/exercise-figures\/Barbell_Squat\.svg\?v=/)
  expect(fetchMock).not.toHaveBeenCalled()
})

test('should repaint the dark file in pink in the dark pink theme, and keep the room free until then', async () => {
  localStorage.setItem(THEME_STORAGE_KEY, 'barbie')
  const { container } = render(<FigureImage exerciseId="Barbell_Squat" />)

  expect(container.querySelector('img')).toBeNull()
  expect(container.firstElementChild).toHaveStyle({ aspectRatio: '400 / 200' })
  await waitFor(() => expect(container.querySelector('img')).not.toBeNull())
  expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/^\/exercise-figures\/Barbell_Squat\.svg\?v=/))
  expect(shown(container)).toMatch(/^data:image\/svg\+xml/)
  expect(shown(container)).toContain(`.p,.x{fill:${muscleColors(THEMES.barbie.colors.accent, 'dark').primary}}`)
})

test('should repaint the light file in the light pink theme', async () => {
  localStorage.setItem(THEME_STORAGE_KEY, 'cute-pink')
  const { container } = render(<FigureImage exerciseId="Barbell_Squat" />)

  await waitFor(() => expect(container.querySelector('img')).not.toBeNull())
  expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/^\/exercise-figures\/light\/Barbell_Squat\.svg/))
})

test('should read and paint a figure once however often it is shown', async () => {
  localStorage.setItem(THEME_STORAGE_KEY, 'barbie')
  const first = render(<><FigureImage exerciseId="Barbell_Squat" /><FigureImage exerciseId="Barbell_Squat" /></>)
  await waitFor(() => expect(first.container.querySelectorAll('img')).toHaveLength(2))
  first.unmount()

  const again = render(<FigureImage exerciseId="Barbell_Squat" />)

  expect(again.container.querySelector('img')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

test('should show the file as built when it cannot be read', async () => {
  localStorage.setItem(THEME_STORAGE_KEY, 'barbie')
  fetchMock.mockRejectedValue(new TypeError('offline'))
  const { container } = render(<FigureImage exerciseId="Barbell_Squat" />)

  await waitFor(() => expect(container.querySelector('img')).not.toBeNull())
  expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^\/exercise-figures\/Barbell_Squat\.svg\?v=/)
})
