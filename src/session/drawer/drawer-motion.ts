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

/** A stretch of the travel, as progress values: where a change starts and where it ends. */
export type Span = readonly [start: number, end: number]

/*
 * The hand-off: the first stretch of the travel, where the minimised bar becomes the top of the open sheet.
 * Each pair is the share of the travel where one change starts and ends. Read upwards (opening):
 * the bar's name and dot go, its clock and set count slide to their place in the toolbar, the bar's tint fades
 * off the sheet, the toolbar's own clock and set count appear under the moved ones, and the bar lets go.
 */
/** The bar's name, status dot and countdown: gone early, so only the shared parts are left to move. */
export const FACE_FADE: Span = [0, 0.1]
/** The bar's arrow turns and fades where it is. */
export const BAR_ARROW_FADE: Span = [0, 0.14]
/** The tab bar slides in from under the screen edge, and is in place a little before the bar lands on it. */
export const TAB_BAR_SLIDE: Span = [0.04, 0.3]
/** The workout under the toolbar: only once the name in the bar has gone, since the workout shows the same name. */
export const CONTENT_FADE: Span = [0.12, 0.3]
/** The bar's tint and coloured edge fade off the sheet's own surface, which has the same shape. */
export const SURFACE_FADE: Span = [0.02, 0.2]
/** The toolbar's arrow turns into place as the bar's arrow has gone. */
export const TOOLBAR_ARROW_FADE: Span = [BAR_ARROW_FADE[1], 0.28]
/** The bar's clock and set count move from their place in the bar to their place in the toolbar, once the name beside them has nearly gone. */
export const SHARED_MOVE: Span = [0.06, 0.28]
/** The toolbar's clock and set count appear exactly under the ones that moved there. */
export const TOOLBAR_SHARED_FADE: Span = [SHARED_MOVE[1], 0.32]
/** Then the bar, with its moved parts and its grabber, fades off the toolbar, whose grabber fades in at the same pace. */
export const BAR_RELEASE: Span = [TOOLBAR_SHARED_FADE[1], 0.38]
/** Finish is the last to come when opening and the first to go when minimising. */
export const FINISH_FADE: Span = [BAR_RELEASE[1], 0.6]
/** How far each arrow turns while it fades: the bar's arrow up and the toolbar's arrow down meet pointing sideways. */
export const ARROW_TURN_DEG = 90

const SETTLE_MIN_MS = 200
const SETTLE_MAX_MS = 420
/** A tap (no finger speed) takes this long for a full travel, and a little less for a short one. */
const SETTLE_TAP_BASE_MS = 260
const SETTLE_TAP_TRAVEL_MS = 160
/** With a decelerating curve the sheet covers the distance in about this many times `distance / start speed`. */
const SETTLE_SPEED_FACTOR = 1.4
/** A calm ease-out for a tap. Its tail is not too long, so the hand-off at the bar gets about half of the time instead of a blink. */
const TAP_EASING = 'cubic-bezier(0.3, 0.5, 0.3, 1)'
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

/** How far along a span the sheet is: 0 before it, 1 after it. */
export function shareOf(progress: number, [start, end]: Span): number {
  return clamp((progress - start) / (end - start), 0, 1)
}

/** The bar's own parts (name, dot, countdown): solid when down, gone early in the travel. */
export function faceOpacity(progress: number): number {
  return 1 - shareOf(progress, FACE_FADE)
}

/** The bar's tint over the sheet's surface. */
export function surfaceOpacity(progress: number): number {
  return 1 - shareOf(progress, SURFACE_FADE)
}

/** The whole bar layer, with the parts that moved up into the toolbar: it lets go once the toolbar's own parts are under them. */
export function barOpacity(progress: number): number {
  return 1 - shareOf(progress, BAR_RELEASE)
}

/** The toolbar's grabber takes over from the bar's at the same pace, so there is only ever one. */
export function toolbarGrabberOpacity(progress: number): number {
  return shareOf(progress, BAR_RELEASE)
}

/** The toolbar's clock and set count: hidden until the bar's have arrived on top of them. */
export function toolbarSharedOpacity(progress: number): number {
  return shareOf(progress, TOOLBAR_SHARED_FADE)
}

/** A toolbar clock or set count with no twin in the bar (the bar shows a rest or "next set" instead) simply fades in. */
export function toolbarLoneOpacity(progress: number): number {
  return shareOf(progress, TOOLBAR_ARROW_FADE)
}

export function finishOpacity(progress: number): number {
  return shareOf(progress, FINISH_FADE)
}

/** How far a shared part has moved from its place in the bar (0) to its place in the toolbar (1). */
export function sharedMoveShare(progress: number): number {
  return shareOf(progress, SHARED_MOVE)
}

/** An arrow that fades while it turns. */
export interface ArrowPose {
  opacity: number
  turnDeg: number
}

/** The bar's arrow up: turns towards sideways as it goes. */
export function barArrowPose(progress: number): ArrowPose {
  const share = shareOf(progress, BAR_ARROW_FADE)
  return { opacity: 1 - share, turnDeg: share * ARROW_TURN_DEG }
}

/** The toolbar's arrow down: comes from sideways, so the two read as one arrow turning over. */
export function toolbarArrowPose(progress: number): ArrowPose {
  const share = shareOf(progress, TOOLBAR_ARROW_FADE)
  return { opacity: share, turnDeg: (share - 1) * ARROW_TURN_DEG }
}

/**
 * The tab bar under the minimised bar, as the share of its own height it is pushed down by. It keeps its layer,
 * on top of the sheet, and slides in from under the screen edge while the sheet comes down behind it: the sheet is
 * solid, so the page never shows between them, and the raised centre button moves with the bar it belongs to.
 */
export function tabBarHiddenShare(progress: number): number {
  return shareOf(progress, TAB_BAR_SLIDE)
}

/** The workout itself: fades in under the bar as the sheet rises. */
export function contentOpacity(progress: number): number {
  return shareOf(progress, CONTENT_FADE)
}

/** Where a shared part sits, measured from the sheet's top left corner. */
export interface PartPlace {
  left: number
  /** The middle of its box: the bar and the toolbar give the same text different line heights. */
  centreY: number
  fontSizePx: number
}

/** A move and a scale about the part's left middle. */
export interface PartShift {
  x: number
  y: number
  scale: number
}

/** What takes a part from its place in the bar onto its twin in the toolbar. */
export function shiftBetween(inBar: PartPlace, inToolbar: PartPlace): PartShift {
  const scale = inBar.fontSizePx > 0 && inToolbar.fontSizePx > 0 ? inToolbar.fontSizePx / inBar.fontSizePx : 1
  return { x: inToolbar.left - inBar.left, y: inToolbar.centreY - inBar.centreY, scale }
}

/** The part of a shift that is done at `share` of the way. */
export function shiftAt(shift: PartShift, share: number): PartShift {
  return { x: shift.x * share, y: shift.y * share, scale: 1 + (shift.scale - 1) * share }
}

export function scrimOpacity(progress: number): number {
  return clampProgress(progress) * SCRIM_MAX_OPACITY
}

/**
 * The progress values an animation from `from` to `to` needs a keyframe at: both ends, plus every point between
 * them where the animated value bends, which is where one of its `spans` starts or ends.
 */
export function keyframeStops(from: number, to: number, spans: readonly Span[] = []): number[] {
  const low = Math.min(from, to)
  const high = Math.max(from, to)
  const bends = [...new Set(spans.flat())].sort((a, b) => a - b).filter((bend) => bend > low && bend < high)
  const stops = [low, ...bends, high]
  return from <= to ? stops : stops.reverse()
}
