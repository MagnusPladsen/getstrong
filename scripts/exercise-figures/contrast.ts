/**
 * Contrast rules the build checks for every figure, in the dark and in the light set: every part of
 * the person has to stand out from the tile, and the parts that move from the parts that stay put.
 */

import { CUE_LEVELS, type CueLevel } from './cue'
import { colorOf, type Variant } from './figure'
import { TONE_EDGE, TONE_FILL, type Tone } from './tones'

/** Relative luminance of a `#rrggbb` colour (WCAG). */
function luminance(hex: string): number {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

/** Contrast ratio of two `#rrggbb` colours, 1–21 (WCAG). */
export function contrast(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}

/** The outline of every part of the person, the far side and the parts that stay put included, against the tile. */
export const MIN_LIMB_CONTRAST = 2.2
/** The fill of a near part against the tile: the far side is carried by its outline alone. */
export const MIN_NEAR_FILL_CONTRAST = 1.12
/** The outline of a near part that moves against the outline of a near part that stays put, per cue level: the less moves, the higher. */
export const MIN_CUE_CONTRAST: Record<CueLevel, number> = { broad: 2, small: 2.1, spot: 2.2 }
/**
 * And no more than this, at any level: the person has to read as one body in one colour family, with
 * the parts that move a little more than subtly picked out, not as a bright limb on a dark body.
 */
export const MAX_CUE_CONTRAST = 2.8
/** The same floor on the far side, where both outlines are dimmer. */
export const MIN_FAR_CUE_CONTRAST = 1.3
/** The fill of a near part that moves against the fill of one that stays put. It cannot be much more: the secondary green has to show on both. */
export const MIN_CUE_FILL_CONTRAST = 1.07

const NEAR_TONES: Tone[] = ['body', 'still', 'move']

/** The tones a figure draws its person in: the plain pair when nothing is picked out, else the moving and the still pairs. */
export function tonesIn(hasCue: boolean): Tone[] {
  return hasCue ? ['still', 'farStill', 'move', 'farMove'] : ['body', 'far']
}

/**
 * What is wrong with the colours of a figure in one set, as notes; empty when all is well.
 * `hasCue` is true for a figure that picks out moving parts, `level` is the strength of its cue.
 */
export function contrastProblems(variant: Variant, hasCue: boolean, level: CueLevel = 'broad'): string[] {
  const problems: string[] = []
  const color = (key: Parameters<typeof colorOf>[1]) => colorOf(variant, key, level)
  const tile = color('card')
  const need = (what: string, value: number, floor: number) => {
    if (value < floor) problems.push(`${variant} set: ${what} is ${value.toFixed(2)}:1, under ${floor}:1`)
  }
  for (const tone of tonesIn(hasCue)) {
    need(`the outline of a "${tone}" part against the tile`, contrast(color(TONE_EDGE[tone]), tile), MIN_LIMB_CONTRAST)
    if (NEAR_TONES.includes(tone)) need(`the fill of a "${tone}" part against the tile`, contrast(color(TONE_FILL[tone]), tile), MIN_NEAR_FILL_CONTRAST)
  }
  if (hasCue) {
    need(`the outline of a moving part against a still one (${level} cue)`, contrast(color('moveEdge'), color('stillEdge')), MIN_CUE_CONTRAST[level])
    if (contrast(color('moveEdge'), color('stillEdge')) > MAX_CUE_CONTRAST) problems.push(`${variant} set: the outline of a moving part against a still one (${level} cue) is ${contrast(color('moveEdge'), color('stillEdge')).toFixed(2)}:1, over ${MAX_CUE_CONTRAST}:1`)
    need(`the outline of a far moving part against a far still one (${level} cue)`, contrast(color('farMoveEdge'), color('farStillEdge')), MIN_FAR_CUE_CONTRAST)
    need(`the fill of a moving part against a still one (${level} cue)`, contrast(color('move'), color('still')), MIN_CUE_FILL_CONTRAST)
  }
  return problems
}

/** Every contrast problem of both sets at every cue level: empty when the palettes hold the rules. */
export function paletteProblems(): string[] {
  return (['dark', 'light'] as const).flatMap((variant) => [...contrastProblems(variant, false), ...CUE_LEVELS.flatMap((level) => contrastProblems(variant, true, level))])
}
