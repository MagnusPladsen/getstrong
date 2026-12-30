/**
 * The tones a body part can be drawn in. A figure picks out the parts that move: they get a somewhat
 * brighter, slightly thicker outline and a fill one step stronger than the plain body, and the parts
 * that stay put are drawn a touch weaker. The difference is kept small on purpose: the person reads as
 * one body in one colour family (see "Parts that move" in docs/exercise-figures.md). When nothing moves (a plank), or the whole body does, every part
 * keeps the plain tone.
 */

import type { CueLevel } from './cue'
import type { ColorKey, Variant } from './figure'
import type { Segment } from './moving'

/**
 * `body` and `far` (the far side of a side view, darker) are the plain tones. `move` and `farMove` are
 * for parts that move, `still` and `farStill` for the parts that stay put while others move.
 */
export type Tone = 'body' | 'far' | 'still' | 'farStill' | 'move' | 'farMove'

export const TONES: Tone[] = ['body', 'far', 'still', 'farStill', 'move', 'farMove']

/** What a part in each tone is filled with. */
export const TONE_FILL: Record<Tone, ColorKey> = { body: 'body', far: 'far', still: 'still', farStill: 'farStill', move: 'move', farMove: 'farMove' }
/** The colour of the outline around a part in each tone, and of the thin lines drawn on it. */
export const TONE_EDGE: Record<Tone, ColorKey> = { body: 'edge', far: 'farEdge', still: 'stillEdge', farStill: 'farStillEdge', move: 'moveEdge', farMove: 'farMoveEdge' }

/** Width of the outline stroke. It is painted under the fill, so half of it shows outside the shape. */
export const EDGE = 2.4
/**
 * The outline of a part that moves is a little thicker, and a little more the less of the person moves.
 * One decimal each: the widths are written into every file.
 */
export const CUE_EDGE_WIDTH: Record<CueLevel, number> = { broad: 2.8, small: 2.9, spot: 3 }
/**
 * Where much of the person moves (`broad`), the outline of a moving part that carries a lit muscle is
 * drawn this wide: a bright thigh takes the eye off a thin line around it (lunges, split squats). It was
 * 5.2 up to v12, which read as a white ring around the leg.
 */
export const LIT_EDGE_WIDTH = 3.8
/** The widest outline a part can get: what the grid in visibility.ts paints for a part that moves. */
export const MOVING_EDGE = Math.max(CUE_EDGE_WIDTH.spot, LIT_EDGE_WIDTH)
export const TONE_EDGE_WIDTH: Record<Tone, number> = { body: EDGE, far: EDGE, still: EDGE, farStill: EDGE, move: MOVING_EDGE, farMove: MOVING_EDGE }
export const isMovingTone = (tone: Tone) => tone === 'move' || tone === 'farMove'

/** The soft halo behind a near part that moves: a wide, very faint line, only when little of the person moves. */
export const HALO: Record<CueLevel, { width: number; opacity: Record<Variant, number> } | undefined> = {
  broad: undefined,
  small: undefined,
  spot: { width: 9, opacity: { dark: 0.06, light: 0.05 } },
}

/** The tone of each part of one arm and one leg. */
export interface LimbTones {
  upperArm: Tone
  /** The forearm with its hand. */
  forearm: Tone
  thigh: Tone
  shin: Tone
  foot: Tone
}

/** The tone of every part of the person. */
export interface Tones {
  head: Tone
  /** The trunk with the neck and the glutes. */
  trunk: Tone
  near: LimbTones
  far: LimbTones
}

const limbIn = (tone: Tone): LimbTones => ({ upperArm: tone, forearm: tone, thigh: tone, shin: tone, foot: tone })

/** A person with nothing picked out, seen from the side: the near side in the body colour, the far side darker. */
export const PLAIN_TONES: Tones = { head: 'body', trunk: 'body', near: limbIn('body'), far: limbIn('far') }
/** The same seen from the front, where both sides of the body are near the viewer. */
export const PLAIN_FRONT_TONES: Tones = { ...PLAIN_TONES, far: PLAIN_TONES.near }

/**
 * The tone of every part of a person of whom the `moving` segments move. Nothing is picked out when
 * the set is empty: a figure where nothing moves looks as it always did.
 */
export function tonesOf(moving: ReadonlySet<Segment> | undefined, isFront: boolean): Tones {
  if (!moving || moving.size === 0) return isFront ? PLAIN_FRONT_TONES : PLAIN_TONES
  const tone = (segment: Segment, isFar: boolean): Tone => (moving.has(segment) ? (isFar ? 'farMove' : 'move') : isFar ? 'farStill' : 'still')
  const limb = (side: 'near' | 'far'): LimbTones => {
    const isFar = side === 'far' && !isFront
    return { upperArm: tone(`${side} upper arm`, isFar), forearm: tone(`${side} forearm`, isFar), thigh: tone(`${side} thigh`, isFar), shin: tone(`${side} shin`, isFar), foot: tone(`${side} foot`, isFar) }
  }
  return { head: tone('head', false), trunk: tone('trunk', false), near: limb('near'), far: limb('far') }
}
