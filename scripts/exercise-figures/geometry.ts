/** Small 2D helpers and a compact SVG path writer for the exercise figures. */

export type Point = [number, number]
/** A cubic Bézier: start, two control points, end. */
export type Cubic = [Point, Point, Point, Point]

export const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]]
export const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
export const times = (a: Point, factor: number): Point => [a[0] * factor, a[1] * factor]
export const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1]
export const cross = (a: Point, b: Point): number => a[0] * b[1] - a[1] * b[0]
export const length = (a: Point): number => Math.hypot(a[0], a[1])
export const distance = (a: Point, b: Point): number => length(sub(a, b))
export const mix = (a: Point, b: Point, amount: number): Point => [a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount]
/** The vector turned a quarter turn: for a direction pointing down the page, its left-hand side on screen. */
export const normal = (a: Point): Point => [-a[1], a[0]]

export function unit(a: Point, fallback: Point = [0, -1]): Point {
  const size = length(a)
  return size < 1e-6 ? fallback : [a[0] / size, a[1] / size]
}

/** `origin` moved `along` px down `axis` and `across` px to its `normal` side. */
export function place(origin: Point, axis: Point, along: number, across: number): Point {
  return [origin[0] + axis[0] * along - axis[1] * across, origin[1] + axis[1] * along + axis[0] * across]
}

/** Interior angle at `joint`, in degrees: 180 is a straight limb, small is folded. */
export function jointAngle(from: Point, joint: Point, to: Point): number {
  const [a, b] = [sub(from, joint), sub(to, joint)]
  const cos = dot(a, b) / ((length(a) || 1) * (length(b) || 1))
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
}

/** Distance from `point` to the line piece between `from` and `to`. */
export function distanceToSegment(point: Point, from: Point, to: Point): number {
  const line = sub(to, from)
  const amount = Math.max(0, Math.min(1, dot(sub(point, from), line) / (dot(line, line) || 1)))
  return distance(point, mix(from, to, amount))
}

/** Smoothness of `smoothLoop`: how far a control point reaches toward the neighbouring points. */
const SMOOTHING = 1 / 6

/** A closed smooth curve through `points`, as one cubic per point (from it to the next). */
export function smoothLoop(points: Point[]): Cubic[] {
  const count = points.length
  const at = (index: number) => points[(index + count) % count]
  return points.map((point, index) => {
    const next = at(index + 1)
    return [point, add(point, times(sub(next, at(index - 1)), SMOOTHING)), sub(next, times(sub(at(index + 2), point), SMOOTHING)), next]
  })
}

/** The first part of a cubic, up to curve parameter `amount`. */
export function cubicStart([p0, p1, p2, p3]: Cubic, amount: number): Cubic {
  const [a, b, c] = [mix(p0, p1, amount), mix(p1, p2, amount), mix(p2, p3, amount)]
  const [d, e] = [mix(a, b, amount), mix(b, c, amount)]
  return [p0, a, d, mix(d, e, amount)]
}

export const reversed = ([p0, p1, p2, p3]: Cubic): Cubic => [p3, p2, p1, p0]

/** The piece of a cubic between curve parameters `from` and `to`. */
export function cubicSlice(curve: Cubic, from: number, to: number): Cubic {
  if (to <= 0) return [curve[0], curve[0], curve[0], curve[0]]
  const head = cubicStart(curve, to)
  return reversed(cubicStart(reversed(head), 1 - from / to))
}

/** An open smooth curve through `points`, as one cubic per gap. Its two ends are free, so it can meet another line at a corner. */
export function smoothPath(points: Point[]): Cubic[] {
  const at = (index: number) => points[Math.max(0, Math.min(points.length - 1, index))]
  return points.slice(0, -1).map((point, index) => {
    const next = at(index + 1)
    return [point, add(point, times(sub(next, at(index - 1)), SMOOTHING)), sub(next, times(sub(at(index + 2), point), SMOOTHING)), next]
  })
}

const tenth = (value: number) => Math.round(value * 10) / 10

function text(value: number): string {
  const rounded = tenth(value)
  if (rounded === 0) return '0'
  return String(rounded).replace(/^(-?)0\./, '$1.')
}

/** Numbers for path data, with a space only where two of them would run together. */
function numbers(values: number[]): string {
  return values.map(text).reduce((all, value) => all + (all && !value.startsWith('-') ? ' ' : '') + value, '')
}

type Stroke = { kind: 'line'; to: Point } | { kind: 'cubic'; control1: Point; control2: Point; to: Point } | { kind: 'arc'; radius: number; to: Point; sweep: 0 | 1; isLarge: boolean }

/**
 * Writes one closed shape as path data: relative commands with one decimal, about half the size of
 * absolute coordinates. Every shape comes out turning the same way, so shapes that share a `<path>`
 * always add up instead of cutting holes in each other.
 */
export class Pen {
  private start: Point = [0, 0]
  private strokes: Stroke[] = []

  move(point: Point): this {
    this.start = point
    return this
  }

  line(point: Point): this {
    this.strokes.push({ kind: 'line', to: point })
    return this
  }

  cubic([, control1, control2, end]: Cubic): this {
    this.strokes.push({ kind: 'cubic', control1, control2, to: end })
    return this
  }

  /** A circular arc to `point`; `sweep` 1 turns clockwise on screen. */
  arc(radius: number, point: Point, sweep: 0 | 1, isLarge = false): this {
    this.strokes.push({ kind: 'arc', radius, to: point, sweep, isLarge })
    return this
  }

  /** Kept so call sites read like a path; the shape is always closed. */
  close(): this {
    return this
  }

  /** Twice the signed area: positive when the shape turns clockwise on screen. */
  private turning(): number {
    let [sum, from] = [0, this.start]
    const corner = (to: Point) => {
      sum += cross(from, to)
      from = to
    }
    for (const stroke of this.strokes) {
      if (stroke.kind === 'cubic') {
        corner(stroke.control1)
        corner(stroke.control2)
      }
      if (stroke.kind === 'arc') {
        const half = times(sub(stroke.to, from), 0.5)
        const bulge = times(unit(normal(half)), (stroke.sweep === 1 ? -1 : 1) * stroke.radius)
        corner(add(add(from, half), bulge))
      }
      corner(stroke.to)
    }
    corner(this.start)
    return sum
  }

  /** The same shape drawn the other way round. */
  private reversedStrokes(): { start: Point; strokes: Stroke[] } {
    const starts = [this.start, ...this.strokes.map((stroke) => stroke.to)]
    const strokes = this.strokes.map((stroke, index): Stroke => {
      const to = starts[index]
      if (stroke.kind === 'cubic') return { kind: 'cubic', control1: stroke.control2, control2: stroke.control1, to }
      if (stroke.kind === 'arc') return { ...stroke, to, sweep: stroke.sweep === 1 ? 0 : 1 }
      return { kind: 'line', to }
    })
    return { start: starts[starts.length - 1], strokes: strokes.reverse() }
  }

  toString(): string {
    const { start, strokes } = this.turning() > 0 ? this.reversedStrokes() : { start: this.start, strokes: this.strokes }
    let [x, y] = [tenth(start[0]), tenth(start[1])]
    let data = `M${numbers([x, y])}`
    const step = (point: Point): [number, number] => [tenth(point[0] - x), tenth(point[1] - y)]
    for (const stroke of strokes) {
      const move = step(stroke.to)
      const isStraight = stroke.kind === 'cubic' && distance(stroke.control2, stroke.to) < 0.01 && step(stroke.control1).every((value) => value === 0)
      if (stroke.kind === 'line' || isStraight) data += `l${numbers(move)}`
      else if (stroke.kind === 'cubic') data += `c${numbers([...step(stroke.control1), ...step(stroke.control2), ...move])}`
      if (stroke.kind === 'arc') data += `a${text(stroke.radius)} ${text(stroke.radius)} 0 ${stroke.isLarge ? 1 : 0} ${stroke.sweep} ${numbers(move)}`
      x = tenth(x + move[0])
      y = tenth(y + move[1])
    }
    return `${data}z`
  }
}

/** A closed path along `cubics`, which must join end to start. */
export function loopData(cubics: Cubic[]): string {
  const pen = new Pen().move(cubics[0][0])
  for (const cubic of cubics) pen.cubic(cubic)
  return pen.close().toString()
}

/** An open line through three points, bent at the middle one: for a thin line drawn on the body. */
export function bentLineData(from: Point, bend: Point, to: Point): string {
  const pair = (point: Point) => numbers([tenth(point[0]), tenth(point[1])])
  return `M${pair(from)}Q${pair(bend)} ${pair(to)}`
}

/** A full circle as path data. */
export function circleData(center: Point, radius: number): string {
  const left: Point = [center[0] - radius, center[1]]
  const right: Point = [center[0] + radius, center[1]]
  return new Pen().move(left).arc(radius, right, 1).arc(radius, left, 1).close().toString()
}
