/**
 * Measures how much of a pose's lit muscles can really be seen. It paints the pose's own drawing,
 * element by element and back to front, onto a small grid that only remembers what kind of thing is
 * on top of each cell: a primary muscle, a secondary muscle or anything else. A muscle that ends up
 * under an arm, a thigh or a dumbbell counts as hidden, exactly as it is in the picture.
 */

import { drawSideBody, frontBodyLayers } from './body'
import { SEAM, drawPose } from './figure'
import { TONE_EDGE_WIDTH, type Tone } from './tones'
import type { PoseCue } from './cue'
import type { Body, Equipment, MuscleLevel, MuscleLevels, Pose } from './figure'
import type { Point } from './geometry'

/** Grid cells per px of the 200×200 pose box, each way. */
const CELLS_PER_PX = 2
const BOX = 200
const SIZE = BOX * CELLS_PER_PX
/** Straight pieces per curve: plenty at this grid size. */
const CURVE_STEPS = 8

/**
 * The least lit area (px² of the 200×200 pose box) of primary muscle that must be visible in each pose.
 * About a 7×7 px patch: on a phone, where a pose is about 170 px wide, that is the smallest lit shape the eye still finds.
 */
export const MIN_PRIMARY_AREA = 50

const OTHER = 0
const CELL_OF: Record<MuscleLevel, number> = { secondary: 1, primary: 2 }

/** A 2×3 matrix: [a, b, c, d, e, f] maps (x, y) to (a·x + c·y + e, b·x + d·y + f). */
type Matrix = [number, number, number, number, number, number]
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0]

function multiply(m: Matrix, n: Matrix): Matrix {
  return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]
}

const apply = (m: Matrix, [x, y]: Point): Point => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
/** How much a matrix scales lengths (the figures only use even scaling). */
const scaleOf = (m: Matrix) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))

/** The matrix of a `transform` attribute made of translate, scale and rotate. */
function parseTransform(text: string): Matrix {
  let matrix = IDENTITY
  for (const [, name, list] of text.matchAll(/(translate|scale|rotate)\(([^)]*)\)/g)) {
    const values = list.split(/[\s,]+/).filter(Boolean).map(Number)
    if (name === 'translate') matrix = multiply(matrix, [1, 0, 0, 1, values[0], values[1] ?? 0])
    if (name === 'scale') matrix = multiply(matrix, [values[0], 0, 0, values[1] ?? values[0], 0, 0])
    if (name === 'rotate') {
      const angle = (values[0] * Math.PI) / 180
      const [cx, cy] = [values[1] ?? 0, values[2] ?? 0]
      const turn: Matrix = [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0]
      matrix = multiply(multiply(multiply(matrix, [1, 0, 0, 1, cx, cy]), turn), [1, 0, 0, 1, -cx, -cy])
    }
  }
  return matrix
}

/** Points along an SVG elliptical arc from `from` to `to` (end point included, start point not). */
function arcPoints(from: Point, rx: number, ry: number, rotation: number, isLarge: boolean, isSweep: boolean, to: Point): Point[] {
  if (rx === 0 || ry === 0 || (from[0] === to[0] && from[1] === to[1])) return [to]
  const phi = (rotation * Math.PI) / 180
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)]
  const [dx, dy] = [(from[0] - to[0]) / 2, (from[1] - to[1]) / 2]
  const [x1, y1] = [cos * dx + sin * dy, -sin * dx + cos * dy]
  const stretch = Math.sqrt(Math.max(1, (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry)))
  const [a, b] = [Math.abs(rx) * stretch, Math.abs(ry) * stretch]
  const under = a * a * y1 * y1 + b * b * x1 * x1
  const factor = (isLarge === isSweep ? -1 : 1) * Math.sqrt(Math.max(0, (a * a * b * b - under) / under))
  const [cx1, cy1] = [(factor * a * y1) / b, (-factor * b * x1) / a]
  const center: Point = [cos * cx1 - sin * cy1 + (from[0] + to[0]) / 2, sin * cx1 + cos * cy1 + (from[1] + to[1]) / 2]
  const start = Math.atan2((y1 - cy1) / b, (x1 - cx1) / a)
  let sweep = Math.atan2((-y1 - cy1) / b, (-x1 - cx1) / a) - start
  if (isSweep && sweep < 0) sweep += 2 * Math.PI
  if (!isSweep && sweep > 0) sweep -= 2 * Math.PI
  const steps = Math.max(2, Math.ceil(Math.abs(sweep) / (Math.PI / 8)))
  const points: Point[] = []
  for (let step = 1; step <= steps; step += 1) {
    const angle = start + (sweep * step) / steps
    points.push([center[0] + a * Math.cos(angle) * cos - b * Math.sin(angle) * sin, center[1] + a * Math.cos(angle) * sin + b * Math.sin(angle) * cos])
  }
  points[points.length - 1] = to
  return points
}

interface Outline {
  points: Point[]
  isClosed: boolean
}

const ARGUMENT_COUNT: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 }

/** Path data as straight-sided outlines, one per sub-path. */
export function flattenPath(data: string): Outline[] {
  const outlines: Outline[] = []
  let current: Point = [0, 0]
  let start: Point = [0, 0]
  let lastControl: Point | undefined
  let open: Outline | undefined
  const lineTo = (point: Point) => {
    if (!open) {
      open = { points: [current], isClosed: false }
      outlines.push(open)
    }
    open.points.push(point)
    current = point
  }
  const curveTo = (control1: Point, control2: Point, end: Point) => {
    const from = current
    for (let step = 1; step <= CURVE_STEPS; step += 1) {
      const t = step / CURVE_STEPS
      const u = 1 - t
      lineTo([u * u * u * from[0] + 3 * u * u * t * control1[0] + 3 * u * t * t * control2[0] + t * t * t * end[0], u * u * u * from[1] + 3 * u * u * t * control1[1] + 3 * u * t * t * control2[1] + t * t * t * end[1]])
    }
  }
  for (const [, letter, list] of data.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const kind = letter.toLowerCase()
    const isRelative = letter === kind
    const values = (list.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number)
    const size = ARGUMENT_COUNT[kind]
    if (kind === 'z') {
      if (open) open.isClosed = true
      current = start
      open = undefined
      lastControl = undefined
      continue
    }
    for (let index = 0; index + size <= values.length; index += size) {
      const args = values.slice(index, index + size)
      const point = (x: number, y: number): Point => (isRelative ? [current[0] + x, current[1] + y] : [x, y])
      if (kind === 'm' && index === 0) {
        current = point(args[0], args[1])
        start = current
        open = undefined
        lastControl = undefined
        continue
      }
      if (kind === 'm' || kind === 'l') lineTo(point(args[0], args[1]))
      if (kind === 'h') lineTo([isRelative ? current[0] + args[0] : args[0], current[1]])
      if (kind === 'v') lineTo([current[0], isRelative ? current[1] + args[0] : args[0]])
      if (kind === 'c') {
        const control2 = point(args[2], args[3])
        curveTo(point(args[0], args[1]), control2, point(args[4], args[5]))
        lastControl = control2
        continue
      }
      if (kind === 'q' || kind === 't') {
        const control: Point = kind === 'q' ? point(args[0], args[1]) : lastControl ? [2 * current[0] - lastControl[0], 2 * current[1] - lastControl[1]] : current
        const end = kind === 'q' ? point(args[2], args[3]) : point(args[0], args[1])
        const from = current
        curveTo([from[0] + ((control[0] - from[0]) * 2) / 3, from[1] + ((control[1] - from[1]) * 2) / 3], [end[0] + ((control[0] - end[0]) * 2) / 3, end[1] + ((control[1] - end[1]) * 2) / 3], end)
        lastControl = control
        continue
      }
      if (kind === 'a') for (const next of arcPoints(current, args[0], args[1], args[2], args[3] === 1, args[4] === 1, point(args[5], args[6]))) lineTo(next)
      lastControl = undefined
    }
  }
  return outlines
}

const attribute = (tag: string, name: string): string | undefined => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
const numberOf = (tag: string, name: string, fallback = 0) => Number(attribute(tag, name) ?? fallback)

function ellipse(cx: number, cy: number, rx: number, ry: number): Outline {
  const points: Point[] = []
  for (let step = 0; step < 24; step += 1) points.push([cx + rx * Math.cos((step * Math.PI) / 12), cy + ry * Math.sin((step * Math.PI) / 12)])
  return { points, isClosed: true }
}

/** The outlines of one shape element, in its own coordinates. */
function outlinesOf(name: string, tag: string): Outline[] {
  if (name === 'path') return flattenPath(attribute(tag, 'd') ?? '')
  if (name === 'circle') return [ellipse(numberOf(tag, 'cx'), numberOf(tag, 'cy'), numberOf(tag, 'r'), numberOf(tag, 'r'))]
  if (name === 'ellipse') return [ellipse(numberOf(tag, 'cx'), numberOf(tag, 'cy'), numberOf(tag, 'rx'), numberOf(tag, 'ry'))]
  if (name === 'line') return [{ points: [[numberOf(tag, 'x1'), numberOf(tag, 'y1')], [numberOf(tag, 'x2'), numberOf(tag, 'y2')]], isClosed: false }]
  if (name === 'rect') {
    const [x, y, width, height] = [numberOf(tag, 'x'), numberOf(tag, 'y'), numberOf(tag, 'width'), numberOf(tag, 'height')]
    return [{ points: [[x, y], [x + width, y], [x + width, y + height], [x, y + height]], isClosed: true }]
  }
  const numbers = (attribute(tag, 'points') ?? '').split(/[\s,]+/).filter(Boolean).map(Number)
  const points: Point[] = []
  for (let index = 0; index + 1 < numbers.length; index += 2) points.push([numbers[index], numbers[index + 1]])
  return [{ points, isClosed: name === 'polygon' }]
}

/** Fills the outlines (non-zero rule, as SVG does) with `value`. */
function fill(grid: Uint8Array, outlines: Outline[], value: number): void {
  const edges: [Point, Point][] = []
  for (const { points } of outlines) for (let index = 0; index < points.length; index += 1) edges.push([points[index], points[(index + 1) % points.length]])
  const ys = edges.flatMap(([from, to]) => [from[1], to[1]])
  const [top, bottom] = [Math.max(0, Math.floor(Math.min(...ys))), Math.min(SIZE - 1, Math.ceil(Math.max(...ys)))]
  for (let row = top; row <= bottom; row += 1) {
    const y = row + 0.5
    const crossings: [number, number][] = []
    for (const [from, to] of edges) {
      if (from[1] <= y === to[1] <= y) continue
      crossings.push([from[0] + ((y - from[1]) / (to[1] - from[1])) * (to[0] - from[0]), to[1] > from[1] ? 1 : -1])
    }
    crossings.sort((a, b) => a[0] - b[0])
    let winding = 0
    for (let index = 0; index + 1 < crossings.length; index += 1) {
      winding += crossings[index][1]
      if (winding === 0) continue
      const [left, right] = [Math.max(0, Math.ceil(crossings[index][0] - 0.5)), Math.min(SIZE - 1, Math.floor(crossings[index + 1][0] - 0.5))]
      for (let column = left; column <= right; column += 1) grid[row * SIZE + column] = value
    }
  }
}

/** Paints a line of the given width along the outlines with `value`. */
function stroke(grid: Uint8Array, outlines: Outline[], width: number, value: number): void {
  const half = width / 2
  for (const { points, isClosed } of outlines) {
    const count = isClosed ? points.length : points.length - 1
    for (let index = 0; index < count; index += 1) {
      const [from, to] = [points[index], points[(index + 1) % points.length]]
      const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
      const squared = dx * dx + dy * dy || 1
      const [left, right] = [Math.max(0, Math.floor(Math.min(from[0], to[0]) - half)), Math.min(SIZE - 1, Math.ceil(Math.max(from[0], to[0]) + half))]
      const [top, bottom] = [Math.max(0, Math.floor(Math.min(from[1], to[1]) - half)), Math.min(SIZE - 1, Math.ceil(Math.max(from[1], to[1]) + half))]
      for (let row = top; row <= bottom; row += 1) {
        for (let column = left; column <= right; column += 1) {
          const [px, py] = [column + 0.5 - from[0], row + 0.5 - from[1]]
          const along = Math.max(0, Math.min(1, (px * dx + py * dy) / squared))
          if (Math.hypot(px - along * dx, py - along * dy) <= half) grid[row * SIZE + column] = value
        }
      }
    }
  }
}

/** One shape element of a drawing, with its outlines in grid cells. */
interface Shape {
  tag: string
  name: string
  outlines: Outline[]
  /** How much the groups around the element scale lengths, grid cells per unit. */
  scale: number
}

/** The shape elements of a drawing in the order they are painted, each with the transforms of its groups applied. */
function shapesOf(drawing: string): Shape[] {
  const shapes: Shape[] = []
  const stack: Matrix[] = [[CELLS_PER_PX, 0, 0, CELLS_PER_PX, 0, 0]]
  for (const [tag, closing, name] of drawing.matchAll(/<(\/?)(\w+)\b[^<>]*>/g)) {
    if (name === 'g') {
      if (closing) stack.pop()
      else stack.push(multiply(stack[stack.length - 1], parseTransform(attribute(tag, 'transform') ?? '')))
      continue
    }
    const matrix = stack[stack.length - 1]
    shapes.push({ tag, name, outlines: outlinesOf(name, tag).map((outline) => ({ ...outline, points: outline.points.map((point) => apply(matrix, point)) })), scale: scaleOf(matrix) })
  }
  return shapes
}

/** Paints a drawing onto the grid, element by element and back to front; `valueOf` gives the cell value for a fill colour. */
function paint(grid: Uint8Array, drawing: string, valueOf: (fillColor: string) => number, strokeValue: number | ((classes: string[]) => number)): void {
  for (const { tag, name, outlines, scale } of shapesOf(drawing)) {
    // A dashed line (motion arrow, ghost plate) is mostly gaps: it hides nothing.
    if (attribute(tag, 'stroke-dasharray')) continue
    const classes = (attribute(tag, 'class') ?? '').split(' ')
    const fillColor = classes.find((token) => !/^[oqs]-/.test(token))
    const hasFill = fillColor !== undefined && attribute(tag, 'fill') !== 'none' && name !== 'line' && name !== 'polyline'
    const outline = classes.find((token) => token.startsWith('o-'))
    const width = outline ? TONE_EDGE_WIDTH[outline.slice(2) as Tone] : classes.some((token) => token.startsWith('q-')) ? SEAM : classes.some((token) => token.startsWith('s-')) ? numberOf(tag, 'stroke-width', 1) : 0
    // The stroke goes first: an outline is painted under its fill, and for the others the order makes no difference here.
    if (width > 0) stroke(grid, outlines, width * scale, typeof strokeValue === 'number' ? strokeValue : strokeValue(classes))
    if (hasFill) fill(grid, outlines, valueOf(fillColor))
  }
}

/** Visible area, in px² of the 200×200 pose box, of the primary and of the secondary muscles of a pose. */
export function litAreas(pose: Pose, other: Pose | undefined, muscles: MuscleLevels): Record<MuscleLevel, number> {
  const grid = new Uint8Array(SIZE * SIZE)
  paint(grid, drawPose(pose, other, muscles), (fillColor) => (fillColor === 'primary' || fillColor === 'secondary' ? CELL_OF[fillColor] : OTHER), OTHER)
  const areas: Record<MuscleLevel, number> = { primary: 0, secondary: 0 }
  for (const cell of grid) {
    if (cell === CELL_OF.primary) areas.primary += 1
    if (cell === CELL_OF.secondary) areas.secondary += 1
  }
  return { primary: areas.primary / CELLS_PER_PX ** 2, secondary: areas.secondary / CELLS_PER_PX ** 2 }
}

/**
 * The middle of the lit muscles in view in a pose, in px of the pose box: of the primary ones, or of the
 * secondary ones when no primary muscle shows. `undefined` when nothing is lit.
 */
export function litCentre(pose: Pose, other: Pose | undefined, muscles: MuscleLevels): Point | undefined {
  const grid = new Uint8Array(SIZE * SIZE)
  paint(grid, drawPose(pose, other, muscles), (fillColor) => (fillColor === 'primary' || fillColor === 'secondary' ? CELL_OF[fillColor] : OTHER), OTHER)
  for (const level of [CELL_OF.primary, CELL_OF.secondary]) {
    let [count, sumX, sumY] = [0, 0, 0]
    for (let cell = 0; cell < grid.length; cell += 1) {
      if (grid[cell] !== level) continue
      count += 1
      sumX += cell % SIZE
      sumY += Math.floor(cell / SIZE)
    }
    if (count > 0) return [(sumX / count + 0.5) / CELLS_PER_PX, (sumY / count + 0.5) / CELLS_PER_PX]
  }
  return undefined
}

// ---------------------------------------------------------------------------------------------------
// Arms and the head
// ---------------------------------------------------------------------------------------------------

/** Head drawn over this much (px²) of the near arm is an error: less is two outlines touching. */
export const MAX_HEAD_OVER_ARM = 4
/** The near arm may cover this share of the head before the pose is flagged: the head has to stay readable. */
export const MAX_HEAD_COVERED = 1 / 3
/** A near-arm bone passing this close (px) to the middle of the head splits the head in two. */
export const HEAD_CENTRE_REACH = 5
/** The last part of the forearm is left out of that: a hand resting at the ear is where it belongs. */
const HAND_SHARE = 0.3
/** A far hand is half swallowed when the head hides more than the first share of it while more than the second is still in view. */
export const HALF_HIDDEN_HAND: [number, number] = [0.25, 0.15]

/** The cells a drawing covers, fills and outlines alike. */
function footprint(drawing: string): Uint8Array {
  const grid = new Uint8Array(SIZE * SIZE)
  paint(grid, drawing, () => 1, 1)
  return grid
}

function distanceToBone(point: Point, from: Point, to: Point): number {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const along = Math.max(0, Math.min(1, ((point[0] - from[0]) * dx + (point[1] - from[1]) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(point[0] - from[0] - along * dx, point[1] - from[1] - along * dy)
}

export interface HeadArmReport {
  /** Must be empty: the head is painted over part of the near arm, which is closer to the viewer. */
  errors: string[]
  /** Should be empty: the arm hides too much of the head, or a far hand is half behind it. */
  warnings: string[]
}

/**
 * How the arms and the head of a pose overlap. A near arm is closer to the viewer than the head, so the
 * head may never be painted over it; and an arm that crosses the middle of the head, or hides a large
 * part of it, makes the head hard to read. In a front view both arms are near arms.
 */
export function headArmReport(pose: Pose, other: Pose | undefined, muscles: MuscleLevels): HeadArmReport {
  const report: HeadArmReport = { errors: [], warnings: [] }
  const isFront = pose.view === 'front'
  const side = isFront ? undefined : drawSideBody(pose, other, muscles)
  const front = isFront ? frontBodyLayers(pose, muscles) : undefined
  const head = footprint(side?.head ?? front?.head ?? '')
  const arm = footprint(side?.nearArm ?? front?.arms ?? '')
  const farHand = footprint(side?.farHand ?? '')
  const isHeadOverArm = side?.isHeadOverArm ?? front?.isHeadOverArm ?? false
  let [headArea, shared, handArea, hiddenHand, shownHand] = [0, 0, 0, 0, 0]
  for (let cell = 0; cell < head.length; cell += 1) {
    headArea += head[cell]
    shared += head[cell] & arm[cell]
    handArea += farHand[cell]
    hiddenHand += farHand[cell] & head[cell]
    shownHand += farHand[cell] & (1 - head[cell]) & (1 - arm[cell])
  }
  const px = (cells: number) => cells / CELLS_PER_PX ** 2
  const name = isFront ? 'arms cover' : 'near arm covers'
  if (isHeadOverArm && px(shared) > MAX_HEAD_OVER_ARM) report.errors.push(`head is drawn over the ${isFront ? 'arms' : 'near arm'} (${Math.round(px(shared))} px²)`)
  if (shared / headArea > MAX_HEAD_COVERED) report.warnings.push(`${name} ${Math.round((100 * shared) / headArea)} % of the head`)
  for (const limbs of isFront ? [pose.body.near, pose.body.far] : [pose.body.near]) {
    if (!limbs?.shoulder || !limbs.elbow || !limbs.hand) continue
    const { shoulder, elbow, hand } = limbs
    const wrist: Point = [elbow[0] + (hand[0] - elbow[0]) * (1 - HAND_SHARE), elbow[1] + (hand[1] - elbow[1]) * (1 - HAND_SHARE)]
    const reach = Math.min(distanceToBone(pose.body.head, shoulder, elbow), distanceToBone(pose.body.head, elbow, wrist))
    if (reach < HEAD_CENTRE_REACH) report.warnings.push(`${isFront ? 'an arm' : 'near arm'} passes ${reach.toFixed(1)} px from the middle of the head`)
  }
  // A far hand that only shows a sliver past the head, or none at all, is hidden cleanly; one that is mostly in view reads as a hand.
  if (handArea > 0 && hiddenHand / handArea > HALF_HIDDEN_HAND[0] && shownHand / handArea > HALF_HIDDEN_HAND[1]) {
    report.warnings.push(`far hand is half hidden by the head (${Math.round((100 * hiddenHand) / handArea)} % behind it)`)
  }
  return report
}

// ---------------------------------------------------------------------------------------------------
// Motion arrows
// ---------------------------------------------------------------------------------------------------

/** An arrow head closer than this (px on the page) to the person or the equipment reads as touching it. */
export const MIN_ARROW_HEAD_GAP = 5
/** The dashed line of an arrow may pass a little closer than its head. */
export const MIN_ARROW_LINE_GAP = 3
/** Gaps are only measured up to this far (px). */
const ARROW_SEARCH = 12
const MOTION_LINE_WIDTH = 2.5

export interface ArrowGaps {
  /** The smallest gap (px on the page) from an arrow head to anything else drawn in the pose. */
  head: number
  /** The same for the dashed lines. */
  line: number
  /** The box around the arrows on the page: left, top, right, bottom. */
  box: [number, number, number, number]
}

/**
 * Measures the motion arrows of a pose against everything else in it (the person, the equipment and the
 * floor line). The pose is painted once; the function it returns measures any set of arrows against it,
 * so many places for an arrow can be tried cheaply. It gives `undefined` when there is no arrow.
 */
export function arrowGapMeter(pose: Pose, other: Pose | undefined, muscles: MuscleLevels): (arrows: Equipment[]) => ArrowGaps | undefined {
  const things = new Uint8Array(SIZE * SIZE)
  const scene = drawPose({ ...pose, equipment: (pose.equipment ?? []).filter((item) => item.type !== 'motion' && item.type !== 'path') }, other, muscles)
  // The shadow under the person is not a thing an arrow can run into.
  paint(things, scene.replace(/<ellipse[^<>]*class="shadow"\/>/g, ''), () => 1, 1)
  const reach = ARROW_SEARCH * CELLS_PER_PX
  /** Distance in cells from a point to the nearest painted cell, at most `reach`. */
  const gapAt = ([x, y]: Point): number => {
    let best = reach
    const [left, right] = [Math.max(0, Math.floor(x - reach)), Math.min(SIZE - 1, Math.ceil(x + reach))]
    const [top, bottom] = [Math.max(0, Math.floor(y - reach)), Math.min(SIZE - 1, Math.ceil(y + reach))]
    for (let row = top; row <= bottom; row += 1) {
      const dy = row + 0.5 - y
      if (Math.abs(dy) >= best) continue
      for (let column = left; column <= right; column += 1) {
        if (things[row * SIZE + column]) best = Math.min(best, Math.hypot(column + 0.5 - x, dy))
      }
    }
    return best
  }
  /** The smallest gap along the sides of an outline. */
  const gapAlong = ({ points, isClosed }: Outline): number => {
    let best = reach
    const count = isClosed ? points.length : points.length - 1
    for (let index = 0; index < count; index += 1) {
      const [from, to] = [points[index], points[(index + 1) % points.length]]
      const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 2))
      for (let step = 0; step <= steps; step += 1) best = Math.min(best, gapAt([from[0] + ((to[0] - from[0]) * step) / steps, from[1] + ((to[1] - from[1]) * step) / steps]))
    }
    return best
  }
  return (arrows) => {
    const motions = arrows.filter((item) => item.type === 'motion')
    if (motions.length === 0) return undefined
    let [head, line] = [reach, reach]
    const box: ArrowGaps['box'] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const { tag, name, outlines, scale } of shapesOf(drawPose({ ...pose, ground: undefined, equipment: motions }, other, muscles, pose.ground))) {
      const classes = (attribute(tag, 'class') ?? '').split(' ')
      const isHead = name === 'polygon' && classes.includes('accent')
      if (!isHead && !(name === 'path' && classes.includes('s-accent'))) continue
      for (const outline of outlines) {
        if (isHead) head = Math.min(head, gapAlong(outline))
        else line = Math.min(line, gapAlong(outline) - (MOTION_LINE_WIDTH * scale) / 2)
        for (const [x, y] of outline.points) {
          box[0] = Math.min(box[0], x / CELLS_PER_PX)
          box[1] = Math.min(box[1], y / CELLS_PER_PX)
          box[2] = Math.max(box[2], x / CELLS_PER_PX)
          box[3] = Math.max(box[3], y / CELLS_PER_PX)
        }
      }
    }
    return { head: head / CELLS_PER_PX, line: Math.max(0, line) / CELLS_PER_PX, box }
  }
}

/** The gaps around the motion arrows of a pose as it is; `undefined` without an arrow. */
export function arrowGaps(pose: Pose, other: Pose | undefined, muscles: MuscleLevels): ArrowGaps | undefined {
  const arrows = (pose.equipment ?? []).filter((item) => item.type === 'motion')
  return arrows.length > 0 ? arrowGapMeter(pose, other, muscles)(arrows) : undefined
}

// ---------------------------------------------------------------------------------------------------
// The parts that move
// ---------------------------------------------------------------------------------------------------

/**
 * The least area (px² of the 200×200 pose box) of the parts that move that must be in view in each pose,
 * outline included. Less than this and the cue is behind a thigh, a bench or a plate: nothing reads as moving.
 */
export const MIN_MOVING_AREA = 150

const MOVING_PART = 1
const MOVING_GEAR = 2
const isMovingGear = (token: string) => /^(?:s-)?(?:metal|iron|equipment|equipmentEdge)Move$/.test(token)

/**
 * Visible area, in px² of the pose box, of the parts of the person that are picked out as moving
 * (fill and outline; a lit muscle on them is not counted) and of the equipment that moves.
 */
export function movingAreas(pose: Pose, other: Pose | undefined, muscles: MuscleLevels, cue: PoseCue): { parts: number; gear: number } {
  const grid = new Uint8Array(SIZE * SIZE)
  const strokeOf = (classes: string[]) => (classes.includes('o-move') || classes.includes('o-farMove') ? MOVING_PART : classes.some(isMovingGear) ? MOVING_GEAR : OTHER)
  paint(grid, drawPose(pose, other, muscles, pose.ground, cue), (fillColor) => (fillColor === 'move' || fillColor === 'farMove' ? MOVING_PART : isMovingGear(fillColor) ? MOVING_GEAR : OTHER), strokeOf)
  let [parts, gear] = [0, 0]
  for (const cell of grid) {
    if (cell === MOVING_PART) parts += 1
    if (cell === MOVING_GEAR) gear += 1
  }
  return { parts: parts / CELLS_PER_PX ** 2, gear: gear / CELLS_PER_PX ** 2 }
}

/**
 * The least area (px² of the pose box) of bold outline that must be in view in each pose of a figure
 * that picks parts out: about 35 px of outline. Less and the parts that move are filled in but not framed.
 */
export const MIN_MOVING_OUTLINE = 60
/**
 * The largest share of the bold outline in view that may touch a lit muscle. A muscle on a part that
 * moves keeps a gap from the part's edge (`LIT_GAP` in body.ts), so what is left is a moving limb that
 * crosses a lit muscle of a part that stays put: the forearm over the biceps at the top of a curl.
 */
export const MAX_LIT_CONTACT = 0.35

const MOVING_OUTLINE = 3
const LIT = 4

/**
 * The bold outline of the parts that move, as it ends up in the picture: `area` is how much of it is in
 * view (px² of the pose box, near and far side), `litContact` the share of it (0–1) that lies right
 * against a lit muscle, where a bright green swallows a bright line.
 */
export function movingOutline(pose: Pose, other: Pose | undefined, muscles: MuscleLevels, cue: PoseCue): { area: number; litContact: number } {
  const grid = new Uint8Array(SIZE * SIZE)
  const strokeOf = (classes: string[]) => (classes.includes('o-move') || classes.includes('o-farMove') ? MOVING_OUTLINE : OTHER)
  paint(grid, drawPose(pose, other, muscles, pose.ground, cue), (fillColor) => (fillColor === 'primary' || fillColor === 'secondary' ? LIT : OTHER), strokeOf)
  let [cells, touching] = [0, 0]
  for (let row = 1; row < SIZE - 1; row += 1) {
    for (let column = 1; column < SIZE - 1; column += 1) {
      const cell = row * SIZE + column
      if (grid[cell] !== MOVING_OUTLINE) continue
      cells += 1
      if (grid[cell - 1] === LIT || grid[cell + 1] === LIT || grid[cell - SIZE] === LIT || grid[cell + SIZE] === LIT) touching += 1
    }
  }
  // A line of outline cells against a muscle is one cell deep: compare it with the outline's length in cells, not with its area.
  const depth = (TONE_EDGE_WIDTH.move / 2) * CELLS_PER_PX
  return { area: cells / CELLS_PER_PX ** 2, litContact: cells === 0 ? 0 : Math.min(1, touching / (cells / depth)) }
}

// ---------------------------------------------------------------------------------------------------
// Room around the person
// ---------------------------------------------------------------------------------------------------

/** The person stays this far (px) inside the 200×200 pose box: the tile's edge is at 4.5, so a hand or a foot never touches it. */
export const MIN_TILE_MARGIN = 12

/** The box around the person of a pose as drawn (scale applied, outline left out): left, top, right, bottom. */
export function personBox(pose: Pose, other: Pose | undefined): [number, number, number, number] {
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const { outlines } of shapesOf(drawPose({ ...pose, ground: undefined, equipment: [] }, other, {}, pose.ground))) {
    for (const { points } of outlines) {
      for (const [x, y] of points) {
        box[0] = Math.min(box[0], x / CELLS_PER_PX)
        box[1] = Math.min(box[1], y / CELLS_PER_PX)
        box[2] = Math.max(box[2], x / CELLS_PER_PX)
        box[3] = Math.max(box[3], y / CELLS_PER_PX)
      }
    }
  }
  return box
}

/** The tile's own edge is at 4.5: equipment and arrows stay this far (px) inside the pose box, so nothing touches it. */
export const MIN_GEAR_MARGIN = 7

/**
 * The box around the equipment and the arrows of a pose as drawn (scale applied, line widths included):
 * left, top, right, bottom. `undefined` for a pose without any. `only` picks the items to measure.
 */
export function gearBox(pose: Pose, other: Pose | undefined, only: (item: Equipment) => boolean = () => true): [number, number, number, number] | undefined {
  const items = (pose.equipment ?? []).filter(only)
  if (items.length === 0) return undefined
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]
  const hidden: Body = { head: [-999, -999], neck: [-999, -998], hip: [-999, -990], near: {} }
  for (const { tag, outlines, scale } of shapesOf(drawPose({ ...pose, ground: undefined, body: hidden, equipment: items }, other, {}, pose.ground))) {
    if ((attribute(tag, 'class') ?? '').split(' ').some((token) => token.startsWith('o-'))) continue
    const half = (numberOf(tag, 'stroke-width', 0) * scale) / 2
    for (const { points } of outlines) {
      for (const [x, y] of points) {
        if (x < -1000) continue
        box[0] = Math.min(box[0], (x - half) / CELLS_PER_PX)
        box[1] = Math.min(box[1], (y - half) / CELLS_PER_PX)
        box[2] = Math.max(box[2], (x + half) / CELLS_PER_PX)
        box[3] = Math.max(box[3], (y + half) / CELLS_PER_PX)
      }
    }
  }
  return box
}

/** Things a hand holds or that mark the movement: these may never touch the tile's edge. Frames, cables and benches may run off the tile, as a machine does. */
const isLooseGear = (item: Equipment) => item.type === 'plate' || item.type === 'dumbbell' || item.type === 'kettlebell' || item.type === 'bar' || item.type === 'ball' || item.type === 'motion'

/** The sides on which a plate, a dumbbell, a bar or an arrow of a pose comes too close to the edge of the tile, as notes. */
export function tightGear(pose: Pose, other: Pose | undefined): string[] {
  const box = gearBox(pose, other, isLooseGear)
  if (!box) return []
  const notes: string[] = []
  if (box[0] < MIN_GEAR_MARGIN) notes.push(`${box[0].toFixed(1)} px from the left edge`)
  if (box[1] < MIN_GEAR_MARGIN) notes.push(`${box[1].toFixed(1)} px from the top edge`)
  if (box[2] > BOX - MIN_GEAR_MARGIN) notes.push(`${(BOX - box[2]).toFixed(1)} px from the right edge`)
  if (box[3] > BOX - MIN_GEAR_MARGIN) notes.push(`${(BOX - box[3]).toFixed(1)} px from the bottom edge`)
  return notes
}

/** The sides on which the person of a pose comes too close to the edge of the tile, as notes. The floor side is left out: feet stand on the floor line. */
export function tightSides(pose: Pose, other: Pose | undefined): string[] {
  const [left, top, right] = personBox(pose, other)
  const notes: string[] = []
  if (left < MIN_TILE_MARGIN) notes.push(`${Math.round(left)} px from the left edge`)
  if (top < MIN_TILE_MARGIN) notes.push(`${Math.round(top)} px from the top edge`)
  if (right > BOX - MIN_TILE_MARGIN) notes.push(`${Math.round(BOX - right)} px from the right edge`)
  return notes
}

/**
 * In a side view the far hand's weight is drawn behind the near one. Their middles have to be this far
 * apart (px), or the two arms and the two weights read as one arm with one weight.
 */
export const MIN_WEIGHT_PAIR_GAP = 7

const isHandWeight = (item: Equipment): item is Extract<Equipment, { type: 'dumbbell' }> => item.type === 'dumbbell'

/** How far apart (px) the near and the far hand weight of a side-view pose are; `undefined` when it does not hold one in each hand. */
export function weightPairGap(pose: Pose): number | undefined {
  if (pose.view === 'front') return undefined
  const weights = (pose.equipment ?? []).filter(isHandWeight)
  const [far, near] = [weights.filter((item) => item.far), weights.filter((item) => !item.far)]
  if (far.length === 0 || near.length === 0) return undefined
  return Math.min(...far.flatMap((behind) => near.map((front) => Math.hypot(behind.at[0] - front.at[0], behind.at[1] - front.at[1]))))
}
