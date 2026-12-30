import { THEMES, type ThemeName } from '@/theme/themes'
import { BUILT_ACCENT, FIGURE_GREYS, MIN_PRIMARY_CONTRAST, MIN_SECONDARY_CONTRAST, contrastRatio, muscleColors, repainted, type FigureSet } from './figure-colors'
import { figurePaintOf, figureSetOf } from './figure-url'

const THEME_NAMES = Object.keys(THEMES) as ThemeName[]
/** The two muscle levels differ by this much in lightness in every theme, so they are told apart without the hue. */
const MIN_LEVEL_CONTRAST = 2.5
/** A lit muscle against the tile it may reach the edge of. */
const MIN_TILE_CONTRAST = 1.5

describe('muscle colours of a figure', () => {
  test.each(THEME_NAMES)('should keep both muscle levels clear on the body and apart from each other in %s', (name) => {
    const set = figureSetOf(name)
    const { primary, secondary } = muscleColors(THEMES[name].colors.accent, set)
    const { move, tile } = FIGURE_GREYS[set]

    expect(contrastRatio(primary, move)).toBeGreaterThanOrEqual(MIN_PRIMARY_CONTRAST)
    expect(contrastRatio(secondary, move)).toBeGreaterThanOrEqual(MIN_SECONDARY_CONTRAST)
    expect(contrastRatio(primary, secondary)).toBeGreaterThanOrEqual(MIN_LEVEL_CONTRAST)
    expect(contrastRatio(secondary, tile)).toBeGreaterThanOrEqual(MIN_TILE_CONTRAST)
  })

  test('should use the accent itself where it is strong enough, as the muscle map does', () => {
    expect(muscleColors(THEMES.volt.colors.accent, 'dark').primary).toBe(THEMES.volt.colors.accent.toLowerCase())
    expect(muscleColors(THEMES['sage-light'].colors.accent, 'light').primary).toBe(THEMES['sage-light'].colors.accent.toLowerCase())
    expect(muscleColors(THEMES.forest.colors.accent, 'dark').primary).toBe(THEMES.forest.colors.accent.toLowerCase())
    // The dark pink accent is a hair under the line: it is lightened by less than the eye can tell.
    expect(contrastRatio(muscleColors(THEMES.barbie.colors.accent, 'dark').primary, THEMES.barbie.colors.accent)).toBeLessThan(1.05)
  })

  test('should lighten a dim accent on the dark tile and darken a pale one on the light tile, keeping its hue', () => {
    const dim = muscleColors('#7f1d1d', 'dark')
    const pale = muscleColors('#fbcfe8', 'light')

    expect(contrastRatio(dim.primary, '#000000')).toBeGreaterThan(contrastRatio('#7f1d1d', '#000000'))
    expect(contrastRatio(pale.primary, '#ffffff')).toBeGreaterThan(contrastRatio('#fbcfe8', '#ffffff'))
    expect(contrastRatio(dim.primary, FIGURE_GREYS.dark.move)).toBeGreaterThanOrEqual(MIN_PRIMARY_CONTRAST)
    expect(contrastRatio(pale.primary, FIGURE_GREYS.light.move)).toBeGreaterThanOrEqual(MIN_PRIMARY_CONTRAST)
  })

  test('should build each set in the accent of the theme that shows it unpainted', () => {
    expect(BUILT_ACCENT.dark).toBe(THEMES.volt.colors.accent.toLowerCase())
    expect(BUILT_ACCENT.light).toBe(THEMES['sage-light'].colors.accent.toLowerCase())
  })
})

describe('which figures a theme shows', () => {
  test('should show the light set in every light theme and the dark set in every dark one', () => {
    for (const name of THEME_NAMES) expect(figureSetOf(name), name).toBe<FigureSet>(THEMES[name].isLight ? 'light' : 'dark')
    expect(figureSetOf('cute-pink')).toBe('light')
    expect(figureSetOf('barbie')).toBe('dark')
  })

  test('should leave the files as built in the default dark theme and the light sage theme', () => {
    expect(figurePaintOf('volt')).toBeNull()
    expect(figurePaintOf('sage-light')).toBeNull()
  })

  test('should repaint the figures in the accent of every other theme whose accent differs', () => {
    for (const name of THEME_NAMES) {
      const set = figureSetOf(name)
      const isBuiltAccent = THEMES[name].colors.accent.toLowerCase() === BUILT_ACCENT[set]
      expect(figurePaintOf(name) === null, name).toBe(isBuiltAccent)
    }
    expect(figurePaintOf('barbie')).toEqual(muscleColors(THEMES.barbie.colors.accent, 'dark'))
    expect(figurePaintOf('cute-pink')).toEqual(muscleColors(THEMES['cute-pink'].colors.accent, 'light'))
  })
})

describe('repainting a figure file', () => {
  const file = '<svg xmlns="http://www.w3.org/2000/svg"><style>.p{fill:#a3e635}.s{fill:#486517}</style><path class="p"/></svg>'

  test('should add the new colours after the built ones, so they win, and leave the drawing alone', () => {
    const result = repainted(file, { primary: '#ff69b4', secondary: '#953d69' })

    expect(result).toContain('<path class="p"/><style>.p,.x{fill:#ff69b4}.s-p,.s-x{stroke:#ff69b4}.s{fill:#953d69}.s-s{stroke:#953d69}</style></svg>')
    expect(result.startsWith(file.slice(0, -'</svg>'.length))).toBe(true)
  })

  test('should hand back what is not a figure file untouched', () => {
    expect(repainted('not found', { primary: '#ff69b4', secondary: '#953d69' })).toBe('not found')
  })
})
