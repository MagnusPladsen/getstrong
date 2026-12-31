/**
 * The numbers behind the workout drawer. `progress` runs from 0 (minimised: only the bar shows above the
 * tab bar) to 1 (open: the workout fills the screen). Everything here is a pure function, so the feel
 * can be tested without a browser.
 */

export type DrawerTarget = 'open' | 'minimised'

/** A finger position at a moment, kept for the last stretch of a drag to read its speed. */
export interface DragSample {
  y: number
  time: number
}

/** A release faster than this (px per ms) decides by its direction, wherever the sheet is. */
export const FLICK_PX_PER_MS = 0.4
/** A release that moved the sheet less than this share of its travel, and slowly, goes back where it came from. */
const HALFWAY = 0.5
/** Only the last stretch of a drag says how fast the finger left. */
const VELOCITY_WINDOW_MS = 100
const MIN_ELAPSED_MS = 1
/** How far the sheet can be pulled past either end, however long the drag. */
const RUBBER_BAND_LIMIT_PX = 56
const RUBBER_BAND_STIFFNESS = 0.55

/** How dark the page under the drawer gets when the drawer is fully open. */
export const SCRIM_MAX_OPACITY = 0.55
/** The minimised bar has faded out by this point of the travel. */
export const FACE_FADE_END = 0.12
/** The workout fades in between these two points, just as the bar goes, so the two are never both readable at once. */
export const CONTENT_FADE_START = 0.06
/** The sheet's surface is solid by this point; it shares the bend with the workout's fade so no extra keyframe is needed. */
export const BACKING_FADE_END = CONTENT_FADE_START
export const CONTENT_FADE_END = 0.22

const SETTLE_MIN_MS = 200
const SETTLE_MAX_MS = 380
/** A tap (no finger speed) takes this long for a full travel, and a little less for a short one. */
const SETTLE_TAP_BASE_MS = 240
const SETTLE_TAP_TRAVEL_MS = 140
/** With a decelerating curve the sheet covers the distance in about this many times `distance / start speed`. */
const SETTLE_SPEED_FACTOR = 1.4
/** A calm ease-out for a tap, close to what a phone's own sheets use. */
const TAP_EASING = 'cubic-bezier(0.32, 0.72, 0, 1)'
const RELEASE_EASING_X1 = 0.2

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value))
}

/** Progress kept inside 0..1, for the parts that do not follow the rubber band. */
export function clampProgress(progress: number): number {
  return clamp(progress, 0, 1)
}

/** Resistance past an end: the further the pull, the less the sheet follows, never beyond the limit. */
export function rubberBand(overPx: number): number {
  if (overPx <= 0) return 0
  return RUBBER_BAND_LIMIT_PX * (1 - 1 / ((overPx * RUBBER_BAND_STIFFNESS) / RUBBER_BAND_LIMIT_PX + 1))
}

/**
 * Where the sheet is while a finger drags it: `startProgress` moved by the finger's travel, with
 * resistance once it passes either end. `deltaY` is positive when the finger moved down.
 */
export function progressForDrag(startProgress: number, deltaY: number, travelPx: number): number {
  if (travelPx <= 0) return startProgress
  const raw = startProgress - deltaY / travelPx
  if (raw > 1) return 1 + rubberBand((raw - 1) * travelPx) / travelPx
  if (raw < 0) return -rubberBand(-raw * travelPx) / travelPx
  return raw
}

/** Finger speed in px per ms at release, positive downwards, read from the last stretch of the drag. */
export function releaseVelocity(samples: DragSample[]): number {
  const last = samples[samples.length - 1]
  if (!last) return 0
  const first = samples.find((sample) => last.time - sample.time <= VELOCITY_WINDOW_MS) ?? last
  // Moves that arrive in the same instant still say which way the finger went.
  return (last.y - first.y) / Math.max(MIN_ELAPSED_MS, last.time - first.time)
}

/** Where a released sheet goes: a flick wins by direction, otherwise the nearer state. */
export function settleTarget(progress: number, velocityY: number): DrawerTarget {
  if (velocityY >= FLICK_PX_PER_MS) return 'minimised'
  if (velocityY <= -FLICK_PX_PER_MS) return 'open'
  return progress >= HALFWAY ? 'open' : 'minimised'
}

export function progressOf(target: DrawerTarget): number {
  return target === 'open' ? 1 : 0
}

export interface Settle {
  durationMs: number
  easing: string
}

/**
 * How the sheet finishes its way to `toProgress`. `velocityY` is the finger's speed (px per ms, positive down);
 * the curve starts at that speed when it points the right way, so the sheet does not stall or jump at release.
 */
export function settleFor(fromProgress: number, toProgress: number, velocityY: number, travelPx: number): Settle {
  const distancePx = Math.abs(toProgress - fromProgress) * travelPx
  // Moving towards open means moving up, which is a negative finger speed.
  const speedTowards = Math.max(0, toProgress > fromProgress ? -velocityY : velocityY)
  if (distancePx < 1) return { durationMs: 0, easing: 'linear' }
  if (speedTowards < FLICK_PX_PER_MS) {
    const share = travelPx > 0 ? clamp(distancePx / travelPx, 0, 1) : 1
    return { durationMs: Math.round(SETTLE_TAP_BASE_MS + SETTLE_TAP_TRAVEL_MS * share), easing: TAP_EASING }
  }
  const durationMs = Math.round(clamp((SETTLE_SPEED_FACTOR * distancePx) / speedTowards, SETTLE_MIN_MS, SETTLE_MAX_MS))
  // A cubic-bezier starts with the slope y1 / x1; in progress per duration the finger moves at speed * duration / distance.
  const startSlope = (speedTowards * durationMs) / distancePx
  const y1 = clamp(RELEASE_EASING_X1 * startSlope, 0, 1)
  return { durationMs, easing: `cubic-bezier(${RELEASE_EASING_X1}, ${y1.toFixed(3)}, 0.2, 1)` }
}

/** How far down the sheet sits, in px. Follows the rubber band past both ends. */
export function sheetOffsetPx(progress: number, travelPx: number): number {
  return (1 - progress) * travelPx
}

/** The minimised bar on top of the sheet: solid when down, gone early in the travel. */
export function faceOpacity(progress: number): number {
  return 1 - clamp(progress / FACE_FADE_END, 0, 1)
}

/**
 * The sheet's own surface: there almost at once, so the tab bar and its centre button are covered before
 * the sheet has moved far, and the bar and the workout always have something solid behind them.
 */
export function backingOpacity(progress: number): number {
  return clamp(progress / BACKING_FADE_END, 0, 1)
}

/**
 * The tab bar under the minimised bar. It keeps its own layer, on top of the sheet, so nothing changes when a drag
 * starts (its raised centre button overlaps the bar). It stays solid until the sheet's surface is solid under it,
 * then fades away with the bar, so the page never shows through and the sheet ends up over it.
 */
export function tabBarOpacity(progress: number): number {
  return 1 - clamp((progress - BACKING_FADE_END) / (FACE_FADE_END - BACKING_FADE_END), 0, 1)
}

/** The workout itself: fades in as the bar fades out, so one becomes the other. */
export function contentOpacity(progress: number): number {
  return clamp((progress - CONTENT_FADE_START) / (CONTENT_FADE_END - CONTENT_FADE_START), 0, 1)
}

export function scrimOpacity(progress: number): number {
  return clampProgress(progress) * SCRIM_MAX_OPACITY
}

/**
 * The progress values an animation from `from` to `to` needs a keyframe at: both ends, plus every
 * point between them where one of the fades bends.
 */
export function keyframeStops(from: number, to: number): number[] {
  const low = Math.min(from, to)
  const high = Math.max(from, to)
  const bends = [0, CONTENT_FADE_START, FACE_FADE_END, CONTENT_FADE_END, 1].filter((bend) => bend > low && bend < high)
  const stops = [low, ...bends, high]
  return from <= to ? stops : stops.reverse()
}
