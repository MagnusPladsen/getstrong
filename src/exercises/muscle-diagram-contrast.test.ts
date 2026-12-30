import { THEMES, type ThemeName } from '@/theme/themes'
import { DIAGRAM_SHARES } from './muscles'

/** The plain body must lift off the card behind it. */
const MIN_BODY_CONTRAST = 1.3
/** Each shade of worked muscle must be a clear step from the one below it. */
const MIN_STEP_CONTRAST = 1.3
/** A solid (primary) muscle against the plain body: the WCAG bar for graphics. */
const MIN_PRIMARY_CONTRAST = 3
/** The stripes of a hatched (secondary) muscle against the pale fill between them. */
const MIN_STRIPE_CONTRAST = 2

type Rgb = [number, number, number]

function toRgb(hex: string): Rgb {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16)) as Rgb
}

function relativeLuminance(color: Rgb): number {
  const [red, green, blue] = color.map((channel) => {
    const share = channel / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrastRatio(first: Rgb, second: Rgb): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

/** The colour you get when `overlay` is painted over `base` at the given opacity, as `color-mix(… transparent)` does. */
function blend(overlay: string, base: string, share: number): Rgb {
  const under = toRgb(base)
  return toRgb(overlay).map((channel, index) => channel * share + under[index] * (1 - share)) as Rgb
}

describe.each(Object.keys(THEMES) as ThemeName[])('%s theme muscle diagram', (name) => {
  const { colors } = THEMES[name]

  describe.each([
    ['card', colors.surface],
    ['page', colors.bg],
  ])('on the %s', (_where, base) => {
    const body = blend(colors.text, base, DIAGRAM_SHARES.body)
    const light = blend(colors.accent, base, DIAGRAM_SHARES.light)
    const medium = blend(colors.accent, base, DIAGRAM_SHARES.medium)
    const full = toRgb(colors.accent)

    test('should make the plain body stand out from the background', () => {
      expect(contrastRatio(body, toRgb(base))).toBeGreaterThanOrEqual(MIN_BODY_CONTRAST)
    })

    test('should make a primary muscle stand out from the plain body', () => {
      expect(contrastRatio(full, body)).toBeGreaterThanOrEqual(MIN_PRIMARY_CONTRAST)
    })

    test('should keep the stripes of a secondary muscle visible', () => {
      expect(contrastRatio(full, blend(colors.accent, base, DIAGRAM_SHARES.hatchBase))).toBeGreaterThanOrEqual(MIN_STRIPE_CONTRAST)
    })

    test('should keep every shade of the sets scale a clear step apart', () => {
      expect(contrastRatio(light, body)).toBeGreaterThanOrEqual(MIN_STEP_CONTRAST)
      expect(contrastRatio(medium, light)).toBeGreaterThanOrEqual(MIN_STEP_CONTRAST)
      expect(contrastRatio(full, medium)).toBeGreaterThanOrEqual(MIN_STEP_CONTRAST)
    })
  })
})
