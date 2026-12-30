import figureIds from './exercise-figures.json'
import { THEME_STORAGE_KEY } from '@/theme/apply-theme'
import { figureLayout, figureUrl } from './figure-url'

afterEach(() => localStorage.clear())

describe('figureUrl', () => {
  test('should point at the dark set by default and at the light set in a light theme', () => {
    expect(figureUrl('Barbell_Squat')).toMatch(/^\/exercise-figures\/Barbell_Squat\.svg\?v=[0-9a-f]{8}$/)
    localStorage.setItem(THEME_STORAGE_KEY, 'cute-pink')
    expect(figureUrl('Barbell_Squat')).toMatch(/^\/exercise-figures\/light\/Barbell_Squat\.svg\?v=[0-9a-f]{8}$/)
  })

  test('should name the drawing of every figure, so a redrawn one is a new address', () => {
    for (const id of figureIds) expect(figureUrl(id, 'dark'), id).toMatch(/\?v=[0-9a-f]{8}$/)
  })

  test('should still give an address for an exercise the build does not know', () => {
    expect(figureUrl('custom-id', 'dark')).toBe('/exercise-figures/custom-id.svg')
  })
})

describe('figureLayout', () => {
  test('should lay a standing figure out as two square tiles side by side', () => {
    expect(figureLayout('Barbell_Squat')).toMatchObject({ isWide: false, width: 400, height: 200, tiles: [[0, 0, 200, 200], [200, 0, 200, 200]] })
  })

  test('should lay a lying figure out as two wide tiles, the start above the end', () => {
    expect(figureLayout('Superman')).toMatchObject({ isWide: true, width: 200, height: 200, tiles: [[0, 0, 200, 100], [0, 100, 200, 100]] })
    for (const id of ['Pushups', 'Plank', 'gs_Hollow_Hold', 'Crunches']) expect(figureLayout(id).isWide, id).toBe(true)
    for (const id of ['Dumbbell_Bicep_Curl', 'Seated_Cable_Rows', 'gs_Wall_Sit']) expect(figureLayout(id).isWide, id).toBe(false)
  })

  test('should crop every thumbnail to a square inside the end tile', () => {
    for (const id of figureIds) {
      const { tiles, thumb } = figureLayout(id)
      const [x, y, width, height] = thumb
      const [tileX, tileY, tileWidth, tileHeight] = tiles[1]
      expect(width, id).toBe(height)
      expect(width, id).toBeGreaterThanOrEqual(60)
      expect(x, id).toBeGreaterThanOrEqual(tileX)
      expect(y, id).toBeGreaterThanOrEqual(tileY)
      expect(x + width, id).toBeLessThanOrEqual(tileX + tileWidth)
      expect(y + height, id).toBeLessThanOrEqual(tileY + tileHeight)
    }
  })
})
