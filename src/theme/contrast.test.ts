import { THEMES, type ThemeColors, type ThemeName } from './themes'

/** WCAG AA for normal-size text. */
const MIN_TEXT_CONTRAST = 4.5
/** WCAG AAA for normal-size text: the bar for body text, which is read at arm's length mid-set. */
const MIN_BODY_CONTRAST = 7
const DONE_TINT_SHARE_LIGHT = 0.1
const DONE_TINT_SHARE_DARK = 0.14
const NEW_PINK_THEMES: ThemeName[] = ['cute-pink', 'barbie']

type Rgb = [number, number, number]

function toRgb(hex: string): Rgb {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16)) as Rgb
}

function relativeLuminance(hex: string): number {
  const [red, green, blue] = toRgb(hex).map((channel) => {
    const share = channel / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** WCAG 2 contrast ratio between two opaque hex colours, from 1 to 21. */
function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

/** The colour you get when `overlay` is painted over `base` at the given opacity. */
function blend(overlay: string, base: string, share: number): string {
  const under = toRgb(base)
  const mixed = toRgb(overlay).map((channel, index) => Math.round(channel * share + under[index] * (1 - share)))
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

/** A ticked-off set row: the accent tint over the exercise card. */
function doneRowColor(colors: ThemeColors, isLight: boolean): string {
  return blend(colors.accent, colors.surface, isLight ? DONE_TINT_SHARE_LIGHT : DONE_TINT_SHARE_DARK)
}

describe.each(Object.keys(THEMES) as ThemeName[])('%s theme contrast', (name) => {
  const { colors } = THEMES[name]

  test('should keep body text very readable on the page and on cards', () => {
    expect(contrastRatio(colors.text, colors.bg)).toBeGreaterThanOrEqual(MIN_BODY_CONTRAST)
    expect(contrastRatio(colors.text, colors.surface)).toBeGreaterThanOrEqual(MIN_BODY_CONTRAST)
    expect(contrastRatio(colors.text, colors.surface2)).toBeGreaterThanOrEqual(MIN_BODY_CONTRAST)
  })

  test('should keep muted text readable on the page and on cards', () => {
    expect(contrastRatio(colors.muted, colors.bg)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
    expect(contrastRatio(colors.muted, colors.surface)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
    expect(contrastRatio(colors.muted, colors.surface2)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
  })

  test('should keep button labels readable on the accent and on the rest colour', () => {
    expect(contrastRatio(colors.onAccent, colors.accent)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
    expect(contrastRatio(colors.onRest, colors.rest)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
  })

  test('should keep accent and rest coloured text readable on the page and on cards', () => {
    for (const ink of [colors.accent, colors.rest]) {
      expect(contrastRatio(ink, colors.bg)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
      expect(contrastRatio(ink, colors.surface)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
    }
  })
})

/** Selected pills and chips: `bg-primary/15` over the page or a card. */
const PILL_TINT_SHARE = 0.15

describe.each(Object.keys(THEMES) as ThemeName[])('%s theme contrast on accent-tinted pills', (name) => {
  const { colors } = THEMES[name]

  test('should keep body text readable on a selected pill, where accent-coloured text is not', () => {
    for (const base of [colors.bg, colors.surface, colors.surface2]) {
      expect(contrastRatio(colors.text, blend(colors.accent, base, PILL_TINT_SHARE))).toBeGreaterThanOrEqual(MIN_BODY_CONTRAST)
    }
  })
})

describe.each(NEW_PINK_THEMES)('%s theme contrast on tinted surfaces', (name) => {
  const { colors, isLight } = THEMES[name]

  test('should keep text, muted text and the accent readable on a ticked-off set row', () => {
    const doneRow = doneRowColor(colors, isLight)
    expect(contrastRatio(colors.text, doneRow)).toBeGreaterThanOrEqual(MIN_BODY_CONTRAST)
    expect(contrastRatio(colors.muted, doneRow)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
    expect(contrastRatio(colors.accent, doneRow)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
  })

  test('should keep accent and rest coloured text readable on chips and inputs', () => {
    expect(contrastRatio(colors.accent, colors.surface2)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
    expect(contrastRatio(colors.rest, colors.surface2)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
  })
})
