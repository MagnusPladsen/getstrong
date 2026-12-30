/**
 * The muscle colours of the how-to figures. A figure file is built in one green per set (dark and light);
 * the app repaints it in the accent of the theme in use, so the figure and the muscle map show the same
 * colour. The colours are worked out from the accent here, with the contrast rules the figures are built to.
 */

export type FigureSet = 'dark' | 'light'

/** The two muscle levels of a figure: `primary` also colours the motion arrow. */
export interface MuscleColors {
  primary: string
  secondary: string
}

/** The greys of each set that the muscle colours have to stand out from (`PALETTES` in scripts/exercise-figures/figure.ts; a test keeps them equal). */
export const FIGURE_GREYS: Record<FigureSet, { tile: string; move: string }> = {
  dark: { tile: '#161618', move: '#4a4a53' },
  light: { tile: '#f4f4f5', move: '#d1d1d8' },
}

/** The accent each set is built in: the default dark theme's and the light sage theme's. */
export const BUILT_ACCENT: Record<FigureSet, string> = { dark: '#a3e635', light: '#15803d' }

/** A primary muscle against the fill of a part that moves, the strongest grey it sits on. */
export const MIN_PRIMARY_CONTRAST = 3.3
/** A secondary muscle against the same fill: the two levels then differ by 2.5:1 or more in lightness, not only in hue. */
export const MIN_SECONDARY_CONTRAST = 1.31
const STEP = 0.002

type Rgb = [number, number, number]

const parse = (hex: string): Rgb => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16)) as Rgb
const format = (rgb: Rgb) => `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`
const mixed = (from: Rgb, to: Rgb, share: number): Rgb => from.map((value, index) => value + (to[index] - value) * share) as Rgb

function luminance(rgb: Rgb): number {
  const [red, green, blue] = rgb.map((value) => {
    const share = value / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** Contrast ratio of two `#rrggbb` colours, 1–21 (WCAG). */
export function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [luminance(parse(first)), luminance(parse(second))].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

const WHITE: Rgb = [255, 255, 255]
const BLACK: Rgb = [0, 0, 0]

/**
 * The muscle colours for an accent. The primary is the accent itself, pushed away from the body grey
 * only as far as it takes to stay clear on it (a lighter tint on the dark tile, a darker shade on the
 * light one). The secondary is the same colour taken toward the tile, as far as it still stands out.
 */
export function muscleColors(accent: string, set: FigureSet): MuscleColors {
  const { move } = FIGURE_GREYS[set]
  const [away, toward] = set === 'dark' ? [WHITE, BLACK] : [BLACK, WHITE]
  const base = parse(accent.toLowerCase())
  let primary = base
  for (let share = STEP; contrastRatio(format(primary), move) < MIN_PRIMARY_CONTRAST && share <= 1; share += STEP) primary = mixed(base, away, share)
  let secondary = primary
  for (let share = STEP; share <= 1; share += STEP) {
    const next = mixed(primary, toward, share)
    if (contrastRatio(format(next), move) < MIN_SECONDARY_CONTRAST) break
    secondary = next
  }
  return { primary: format(primary), secondary: format(secondary) }
}

/**
 * The class names a figure file uses for what follows the accent (`CLASS_NAMES` in scripts/exercise-figures/figure.ts):
 * `p` and `s` fill the two muscle levels, `x` the arrow; `s-…` are the same colours as a line.
 */
const repaintRules = ({ primary, secondary }: MuscleColors) => `.p,.x{fill:${primary}}.s-p,.s-x{stroke:${primary}}.s{fill:${secondary}}.s-s{stroke:${secondary}}`

/** The text of a figure file with its muscles and arrows in other colours: a second style block that overrules the built one. */
export function repainted(svg: string, colors: MuscleColors): string {
  const end = svg.lastIndexOf('</svg>')
  return end < 0 ? svg : `${svg.slice(0, end)}<style>${repaintRules(colors)}</style>${svg.slice(end)}`
}
