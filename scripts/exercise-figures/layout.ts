/**
 * How the two poses of a figure are laid out. Most figures are a `pair`: two square tiles side by
 * side. A person lying or stretched out on the floor is three or four times as long as high, so in a
 * square tile it stays small; such a figure is `wide`: two tiles of 2:1, the start above the end, and
 * the app shows it at full width. The build fits a wide figure to its tile itself, the same for both
 * poses, so the person fills it.
 */

import { gearBox, litCentre, personBox, MIN_GEAR_MARGIN, MIN_TILE_MARGIN } from './visibility'
import { WIDE_TILE, type Figure, type MuscleLevels, type Pose } from './figure'

export type Box = [left: number, top: number, right: number, bottom: number]

/** The floor line of a wide tile is at least this far above the tile's bottom, as in a square tile. */
const FLOOR_MARGIN = 10
/**
 * A figure is laid out wide when its person can then be drawn at this share of full size or more:
 * twice the width on the screen, so at least 1.6 times as large as a full-size person in a square tile.
 */
export const MIN_WIDE_SCALE = 0.8
/** A figure whose pose file asks for the wide layout is still drawn this large or more: under half size a square tile shows it larger. */
export const MIN_ASKED_WIDE_SCALE = 0.55
/** And when the room the two poses need is at least this much longer than high: a seated person gains nothing from a long tile. */
export const MIN_WIDE_SHAPE = 1.5
/** A wide figure is never drawn larger than this: a short pose would look like a close-up. */
export const MAX_WIDE_SCALE = 1.1
/** How much of the room left over above and below the pose goes above it: the floor sits low in the tile. */
const SPARE_ABOVE = 0.6

/** Where a wide figure's poses are drawn: `scale` about the origin, then moved by `dx`, `dy`, in tile px. */
export interface WideFit {
  scale: number
  dx: number
  dy: number
}

/** A pose as it is written, without the `scale` that fits it to a square tile. */
const unscaled = (pose: Pose): Pose => ({ ...pose, scale: undefined })

const union = (boxes: Box[]): Box => [Math.min(...boxes.map((box) => box[0])), Math.min(...boxes.map((box) => box[1])), Math.max(...boxes.map((box) => box[2])), Math.max(...boxes.map((box) => box[3]))]
const grown = ([left, top, right, bottom]: Box, margin: number): Box => [left - margin, top - margin, right + margin, bottom + margin]

/** The room one pose needs at full size: the person and everything around it, with the margins a tile keeps. */
function roomOf(pose: Pose, other: Pose): Box {
  const raw = unscaled(pose)
  const boxes: Box[] = [grown(personBox(raw, unscaled(other)), MIN_TILE_MARGIN)]
  const gear = gearBox(raw, unscaled(other))
  if (gear) boxes.push(grown(gear, MIN_GEAR_MARGIN))
  const room = union(boxes)
  // The floor line is the bottom of the pose: feet and hands stand on it.
  return pose.ground === undefined ? room : [room[0], room[1], room[2], pose.ground + FLOOR_MARGIN]
}

/**
 * The fit of a figure that is laid out wide, or `undefined` for a pair of square tiles. `layout` in
 * the pose file settles it when the rule picks wrongly.
 */
export function wideFitOf(figure: Figure): WideFit | undefined {
  if (figure.layout === 'pair') return undefined
  const [start, end] = figure.poses
  if (start.ground !== end.ground) return undefined
  const [left, top, right, bottom] = union([roomOf(start, end), roomOf(end, start)])
  const scale = Math.min(MAX_WIDE_SCALE, WIDE_TILE.width / (right - left), WIDE_TILE.height / (bottom - top))
  const isLong = (right - left) / (bottom - top) >= MIN_WIDE_SHAPE
  if (figure.layout !== 'wide' && (scale < MIN_WIDE_SCALE || !isLong)) return undefined
  const spare = WIDE_TILE.height - (bottom - top) * scale
  return { scale, dx: WIDE_TILE.width / 2 - ((left + right) / 2) * scale, dy: spare * SPARE_ABOVE - top * scale }
}

/** The box around the person of a pose in its tile, as the figure draws it: fitted when wide, else with the pose's own `scale`. */
export function drawnPersonBox(pose: Pose, other: Pose, fit: WideFit | undefined): Box {
  if (!fit) return personBox(pose, other)
  const [left, top, right, bottom] = personBox(unscaled(pose), unscaled(other))
  return [left * fit.scale + fit.dx, top * fit.scale + fit.dy, right * fit.scale + fit.dx, bottom * fit.scale + fit.dy]
}

/** Room (px) a thumbnail leaves around the person. */
const THUMB_MARGIN = 8
/** A thumbnail keeps this far (px) inside its tile, so the tile's border and round corners stay out of it. */
const THUMB_INSET = 6.5
/**
 * A thumbnail shows at most a square of this size (px of the file). A standing person is 160 px high and
 * 50 wide: whole, it would be a thin line in a 44 px thumbnail. So a larger person is cropped around the
 * muscles the exercise works, as a photo would be.
 */
const MAX_THUMB = 118

/**
 * The square of the figure file that a small thumbnail shows: the end pose, cropped to the person, and
 * to the worked muscles when the person is larger than a thumbnail can show. [x, y, size] in the px of the file.
 */
export function thumbOf(figure: Figure, fit: WideFit | undefined, muscles: MuscleLevels = {}): [number, number, number] {
  const [start, end] = figure.poses
  const box = drawnPersonBox(end, start, fit)
  const tile = fit ? WIDE_TILE : { width: 200, height: 200 }
  const origin = fit ? [0, WIDE_TILE.height] : [200, 0]
  const size = Math.min(Math.max(box[2] - box[0], box[3] - box[1]) + 2 * THUMB_MARGIN, MAX_THUMB, tile.width - 2 * THUMB_INSET, tile.height - 2 * THUMB_INSET)
  // Where the eye should land: the lit muscles, in the same px as the box.
  const lit = fit ? litCentre(unscaled(end), unscaled(start), muscles) : litCentre(end, start, muscles)
  const focus: [number, number] = lit ? (fit ? [lit[0] * fit.scale + fit.dx, lit[1] * fit.scale + fit.dy] : lit) : [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]
  const start1 = (axis: 0 | 1) => {
    const [low, high, extent] = [box[axis] - THUMB_MARGIN, box[axis + 2] + THUMB_MARGIN, axis === 0 ? tile.width : tile.height]
    // A person that fits is centred; a larger one is cropped around the focus, without showing more empty tile than person.
    const wanted = high - low <= size ? (low + high) / 2 - size / 2 : Math.max(low, Math.min(high - size, focus[axis] - size / 2))
    return Math.max(THUMB_INSET, Math.min(extent - THUMB_INSET - size, wanted))
  }
  const round = (value: number) => Math.round(value * 10) / 10
  return [round(origin[0] + start1(0)), round(origin[1] + start1(1)), round(size)]
}
