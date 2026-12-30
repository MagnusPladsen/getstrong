import { THEMES, type ThemeName } from '@/theme/themes'
import { readStoredTheme } from '@/theme/use-theme'
import figureData from './exercise-figures-data.json'
import { BUILT_ACCENT, muscleColors, type FigureSet, type MuscleColors } from './figure-colors'

/** What the build knows about a figure: `v` names its drawing, `wide` marks two wide tiles one above the other, `thumb` is the square [x, y, size] a thumbnail shows. */
interface FigureData {
  v: string
  wide?: boolean
  thumb: number[]
}

const FIGURE_DATA: Record<string, FigureData | undefined> = figureData

/** Figures are image files with their own tile: dark themes show the dark set, light themes the light set. */
export function figureSetOf(theme: ThemeName): FigureSet {
  return THEMES[theme].isLight ? 'light' : 'dark'
}

/**
 * Where the figure of an exercise is, in the set of the theme in use. The `v` changes when the drawing
 * does: a redrawn figure is then a new address, so the app never shows an old drawing from its cache.
 */
export function figureUrl(exerciseId: string, set: FigureSet = figureSetOf(readStoredTheme())): string {
  const version = FIGURE_DATA[exerciseId]?.v
  return `/exercise-figures/${set === 'light' ? 'light/' : ''}${exerciseId}.svg${version ? `?v=${version}` : ''}`
}

const paints = new Map<ThemeName, MuscleColors | null>()

/**
 * The muscle colours a theme repaints the figures in, so they match its muscle map. `null` when the
 * files already have them: the default dark theme and the light sage theme show the files as built.
 */
export function figurePaintOf(theme: ThemeName): MuscleColors | null {
  const known = paints.get(theme)
  if (known !== undefined) return known
  const set = figureSetOf(theme)
  const [colors, built] = [muscleColors(THEMES[theme].colors.accent, set), muscleColors(BUILT_ACCENT[set], set)]
  const paint = colors.primary === built.primary && colors.secondary === built.secondary ? null : colors
  paints.set(theme, paint)
  return paint
}

/** The size of a figure file in its own px, and the part of it that holds each pose. */
export interface FigureLayout {
  isWide: boolean
  width: number
  height: number
  /** [x, y, width, height] of the start and of the end tile. */
  tiles: [Crop, Crop]
  /** The square around the person in the end pose, for a thumbnail. */
  thumb: Crop
}

/** A part of a figure file: [x, y, width, height] in the file's px. */
export type Crop = [number, number, number, number]

const PAIR_TILES: [Crop, Crop] = [[0, 0, 200, 200], [200, 0, 200, 200]]
const WIDE_TILES: [Crop, Crop] = [[0, 0, 200, 100], [0, 100, 200, 100]]

/** How the figure of an exercise is laid out: two square tiles side by side, or two wide ones stacked when the person lies or is stretched out. */
export function figureLayout(exerciseId: string): FigureLayout {
  const data = FIGURE_DATA[exerciseId]
  const isWide = data?.wide === true
  const tiles = isWide ? WIDE_TILES : PAIR_TILES
  const [x, y, size] = data?.thumb ?? tiles[1]
  return { isWide, width: isWide ? 200 : 400, height: 200, tiles, thumb: [x, y, size, size] }
}
