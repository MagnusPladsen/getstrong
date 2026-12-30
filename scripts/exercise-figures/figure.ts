/**
 * Draws GetStrong's exercise figures: a side-view pictogram per pose, start and end side by side.
 * Poses live in scripts/exercise-figures/poses/<exerciseId>.json; see docs/exercise-figures.md.
 */

export type Point = [number, number]
export type Toes = 'right' | 'left' | 'up' | 'front' | 'none'

export interface Limbs {
  shoulder?: Point
  elbow?: Point
  hand?: Point
  /** Optional knuckles, about 10 px past `hand`: bends the wrist. Only for exercises where the wrist moves. */
  fist?: Point
  hip?: Point
  knee?: Point
  ankle?: Point
  toes?: Toes
  /** Degrees the heel is lifted, turning the shoe about the ankle so the toes point down (calf raises). Side-view shoes only. */
  footAngle?: number
}

export interface Body {
  head: Point
  neck: Point
  hip: Point
  near: Limbs
  far?: Limbs
}

export type Layer = 'back' | 'middle' | 'front'

export type Equipment =
  | { type: 'plate'; at: Point; layer?: Layer; ghost?: boolean }
  | { type: 'dumbbell'; at: Point; angle?: number; layer?: Layer; far?: boolean }
  | { type: 'kettlebell'; at: Point; layer?: Layer }
  | { type: 'bar'; from: Point; to: Point; layer?: Layer }
  | { type: 'cable'; from: Point; to: Point; layer?: Layer }
  | { type: 'pulley'; at: Point; layer?: Layer }
  | { type: 'bench'; at: Point; width: number; angle?: number; height?: number; layer?: Layer }
  | { type: 'pad'; at: Point; width: number; height: number; angle?: number; layer?: Layer }
  | { type: 'frame'; points: Point[]; layer?: Layer }
  | { type: 'mat'; at: Point; width: number; layer?: Layer }
  | { type: 'box'; at: Point; width: number; height: number; layer?: Layer }
  | { type: 'ball'; at: Point; radius?: number; layer?: Layer }
  | { type: 'motion'; d: string }
  | { type: 'path'; from: Point; to: Point }

export interface Pose {
  label: string
  /** Floor height; omit for no floor (hanging). */
  ground?: number
  /** `front`: the person faces the viewer; `near` is their left side (viewer's right), `far` their right. Default `side`. */
  view?: 'side' | 'front'
  /** Shrinks the whole pose toward the floor centre, for poses too tall for the box (overhead lockouts). Use the same value on both poses. */
  scale?: number
  body: Body
  equipment?: Equipment[]
}

export interface Figure {
  id: string
  poses: [Pose, Pose]
}

export type Variant = 'dark' | 'light'

type ColorKey = 'card' | 'cardEdge' | 'floor' | 'shadow' | 'body' | 'arm' | 'farLeg' | 'farArm' | 'metal' | 'iron' | 'ironDark' | 'equipment' | 'equipmentEdge' | 'accent'

/**
 * Fixed colours, one set per variant. A figure is loaded as an image, so the app's theme colours cannot
 * reach inside it: each file brings its own tile, dark for dark themes and light for light themes.
 */
const PALETTES: Record<Variant, Record<ColorKey, string>> = {
  dark: {
    card: '#161618',
    cardEdge: '#26262b',
    floor: '#2a2a2e',
    shadow: '#0b0b0c',
    body: '#d4d4d8',
    arm: '#b4b4bb',
    farLeg: '#71717a',
    farArm: '#5f5f67',
    metal: '#a1a1aa',
    iron: '#71717a',
    ironDark: '#27272a',
    equipment: '#3f3f46',
    equipmentEdge: '#52525b',
    accent: '#b6f23f',
  },
  light: {
    card: '#f4f4f5',
    cardEdge: '#e0e0e4',
    floor: '#cfcfd5',
    shadow: '#e2e2e6',
    body: '#3f3f46',
    arm: '#5a5a63',
    farLeg: '#a1a1aa',
    farArm: '#b1b1b9',
    metal: '#71717a',
    iron: '#8e8e98',
    ironDark: '#dcdce0',
    equipment: '#c3c3ca',
    equipmentEdge: '#a8a8b1',
    accent: '#3f8f0b',
  },
}

/** Short class names for the output: `b` fills with the body colour, `s-b` strokes with it. */
const CLASS_NAMES: Record<ColorKey, string> = {
  card: 'c',
  cardEdge: 'ce',
  floor: 'fl',
  shadow: 'sh',
  body: 'b',
  arm: 'a',
  farLeg: 'l2',
  farArm: 'a2',
  metal: 'm',
  iron: 'i',
  ironDark: 'id',
  equipment: 'e',
  equipmentEdge: 'ee',
  accent: 'x',
}

/** Class for a shape with the dark edge around it: the tile colour as a stroke, painted under the fill. */
const OUTLINE_CLASS = 'o'
const EDGE = 3.5

/** The rules a drawing really uses, so no file carries colours it never shows. */
function styleSheet(variant: Variant, drawing: string): string {
  const used = new Set([...drawing.matchAll(/class="([^"]+)"/g)].flatMap((match) => match[1].split(' ')))
  const rules = (Object.keys(CLASS_NAMES) as ColorKey[]).flatMap((key) => {
    const name = CLASS_NAMES[key]
    return [used.has(name) ? `.${name}{fill:${PALETTES[variant][key]}}` : '', used.has(`s-${name}`) ? `.s-${name}{stroke:${PALETTES[variant][key]}}` : '']
  })
  const outline = used.has(OUTLINE_CLASS) ? `.${OUTLINE_CLASS}{stroke:${PALETTES[variant].card};stroke-width:${EDGE};stroke-linejoin:round;paint-order:stroke}` : ''
  return `<style>${rules.join('')}${outline}</style>`
}

/** Swaps the readable colour keys the drawing code writes in `class` for their short names. */
function shortenClasses(svg: string): string {
  const short = (token: string) => (token === 'outline' ? OUTLINE_CLASS : token.startsWith('s-') ? `s-${CLASS_NAMES[token.slice(2) as ColorKey]}` : CLASS_NAMES[token as ColorKey])
  return svg.replace(/class="([^"]+)"/g, (_match, tokens: string) => `class="${tokens.split(' ').map(short).join(' ')}"`)
}

/** A joint folded tighter than this (degrees) gets a dark crease line. */
const CREASE_ANGLE = 100
const round = (value: number) => Math.round(value * 10) / 10

/** Path data for a straight limb part as one rounded shape: `startWidth` wide at `from`, `endWidth` wide at `to`. */
function taperData(from: Point, to: Point, startWidth: number, endWidth: number): string {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const length = Math.hypot(dx, dy)
  const [r1, r2] = [round(startWidth / 2), round(endWidth / 2)]
  if (length < 0.5) {
    const radius = Math.max(r1, r2)
    return `M${round(from[0] - radius)} ${from[1]}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0Z`
  }
  const [nx, ny] = [-dy / length, dx / length]
  const at = (point: Point, radius: number, side: number) => `${round(point[0] + nx * radius * side)} ${round(point[1] + ny * radius * side)}`
  return `M${at(from, r1, 1)}L${at(to, r2, 1)}A${r2} ${r2} 0 0 0 ${at(to, r2, -1)}L${at(from, r1, -1)}A${r1} ${r1} 0 0 0 ${at(from, r1, 1)}Z`
}

/** A straight limb part, filled, with no edge. */
function taper(from: Point, to: Point, startWidth: number, endWidth: number, color: ColorKey): string {
  return `<path d="${taperData(from, to, startWidth, endWidth)}" class="${color}"/>`
}

/**
 * Shapes of one colour with a dark edge so overlapping parts stay readable. They share one element, so
 * all the edges are painted before any fill: where two of them meet there is no line between them.
 */
function outlined(shapes: string[], color: ColorKey): string {
  return `<path d="${shapes.join('')}" class="${color} outline"/>`
}

/** A limb segment with a dark edge. */
function segment(from: Point, to: Point, startWidth: number, endWidth: number, color: ColorKey): string {
  return outlined([taperData(from, to, startWidth, endWidth)], color)
}

/** Interior angle at `joint`, in degrees: 180 is a straight limb, small is folded. */
function jointAngle(from: Point, joint: Point, to: Point): number {
  const [ax, ay] = [from[0] - joint[0], from[1] - joint[1]]
  const [bx, by] = [to[0] - joint[0], to[1] - joint[1]]
  const cos = (ax * bx + ay * by) / ((Math.hypot(ax, ay) || 1) * (Math.hypot(bx, by) || 1))
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
}

/**
 * Two segments meeting at a joint, drawn as one smooth shape. The dark crease between them only appears
 * when the joint folds past `CREASE_ANGLE`, so a straight arm or leg is one clean line and a folded one
 * still shows which part lies on top.
 */
function limb(root: Point, joint: Point, tip: Point, widths: [number, number, number, number], color: ColorKey): string {
  const [rootWidth, jointWidth, lowerWidth, tipWidth] = widths
  if (jointAngle(root, joint, tip) < CREASE_ANGLE) return segment(root, joint, rootWidth, jointWidth, color) + segment(joint, tip, lowerWidth, tipWidth, color)
  return outlined([taperData(root, joint, rootWidth, jointWidth), taperData(joint, tip, lowerWidth, tipWidth)], color)
}

function shoe(ankle: Point, toes: Toes, color: ColorKey, footAngle = 0): string {
  if (toes === 'none') return ''
  const [x, y] = ankle
  if (toes === 'front') return `<rect x="${x - 7}" y="${y - 3}" width="14" height="10" rx="4.5" class="${color} s-card" stroke-width="2"/>`
  if (toes === 'up') return `<rect x="${x - 4}" y="${y - 22}" width="9" height="22" rx="4" class="${color} s-card" stroke-width="2"/>`
  const direction = toes === 'right' ? 1 : -1
  const d = `M${x - 6 * direction} ${y + 1}q0 -5 ${6 * direction} -5h${4 * direction}q${4 * direction} 0 ${8 * direction} 4l${6 * direction} 3q${3 * direction} 1 ${3 * direction} 4v1h${-27 * direction}z`
  const turn = footAngle ? ` transform="rotate(${footAngle * direction} ${x} ${y})"` : ''
  return `<path d="${d}" class="${color} s-card" stroke-width="2" stroke-linejoin="round"${turn}/>`
}

const THIGH: [number, number] = [18, 13]
const SHIN: [number, number] = [12.5, 8.5]

/**
 * A leg in two layers: the dark edge of the thigh, and everything else. The near leg's thigh edge can
 * then go under the torso fill, so hip and trunk read as one body instead of a doll's ball joint.
 */
function leg(hip: Point, limbs: Limbs, color: ColorKey): { thighEdge: string; rest: string } {
  if (!limbs.knee || !limbs.ankle) return { thighEdge: '', rest: '' }
  const root = limbs.hip ?? hip
  const thighEdge = taper(root, limbs.knee, THIGH[0] + EDGE, THIGH[1] + EDGE, 'card')
  const thigh = taper(root, limbs.knee, THIGH[0], THIGH[1], color)
  const shin = segment(limbs.knee, limbs.ankle, SHIN[0], SHIN[1], color)
  const isCreased = jointAngle(root, limbs.knee, limbs.ankle) < CREASE_ANGLE
  // Creased: the shin's edge shows over the thigh. Otherwise the thigh covers it and the knee is smooth.
  const legFill = isCreased ? thigh + shin : shin + thigh
  return { thighEdge, rest: legFill + shoe(limbs.ankle, limbs.toes ?? 'right', color, limbs.footAngle) }
}

function arm(limbs: Limbs, color: ColorKey): string {
  if (!limbs.shoulder || !limbs.elbow || !limbs.hand) return ''
  const wrist = limbs.fist ? segment(limbs.hand, limbs.fist, 7, 8, color) : ''
  const [x, y] = limbs.fist ?? limbs.hand
  return (
    limb(limbs.shoulder, limbs.elbow, limbs.hand, [11, 8.5, 8.5, 6.5], color) +
    wrist +
    `<circle cx="${x}" cy="${y}" r="5.5" class="${color} s-card" stroke-width="2"/>`
  )
}

/** The trunk, from neck to hip; `underFill` (dark edges of other parts) ends up under its fill. */
function torso(neck: Point, hip: Point, underFill = ''): string {
  const chest: Point = [round(neck[0] * 0.55 + hip[0] * 0.45), round(neck[1] * 0.55 + hip[1] * 0.45)]
  return underFill + outlined([taperData(neck, chest, 23, 19), taperData(chest, hip, 19, 18)], 'body')
}

/** A hip folded tighter than this (degrees) keeps the thigh's dark edge over the torso. */
const HIP_CREASE_ANGLE = 55
const HIP_MERGE_DISTANCE = 8

/** Whether the near thigh starts at the trunk's hip and is open enough to be drawn as one shape with it. */
function isHipMerged(body: Body): boolean {
  if (!body.near.knee) return false
  const root = body.near.hip ?? body.hip
  const isAtHip = Math.hypot(root[0] - body.hip[0], root[1] - body.hip[1]) <= HIP_MERGE_DISTANCE
  return isAtHip && jointAngle(body.neck, root, body.near.knee) >= HIP_CREASE_ANGLE
}

function head(center: Point, neck: Point): string {
  return (
    segment(neck, center, 9, 8, 'body') +
    `<circle cx="${center[0]}" cy="${center[1]}" r="13" class="card"/><circle cx="${center[0]}" cy="${center[1]}" r="11.5" class="body"/>`
  )
}

function rotated(at: Point, angle: number | undefined, inner: string): string {
  return angle ? `<g transform="rotate(${angle} ${at[0]} ${at[1]})">${inner}</g>` : inner
}

/** End point of each sub-path in a motion `d`, which only uses M, L, Q and A (either case). */
function subPaths(d: string): { d: string; start: Point; points: Point[] }[] {
  const result: { d: string; start: Point; points: Point[] }[] = []
  let current: Point = [0, 0]
  for (const command of d.match(/[a-zA-Z][^a-zA-Z]*/g) ?? []) {
    const letter = command[0]
    const numbers = command.slice(1).match(/-?\d*\.?\d+/g)?.map(Number) ?? []
    const [x, y] = numbers.slice(-2)
    const isRelative = letter === letter.toLowerCase()
    const start = current
    current = isRelative ? [current[0] + x, current[1] + y] : [x, y]
    if (letter.toLowerCase() === 'm') result.push({ d: '', start: current, points: [current] })
    else {
      const last = result[result.length - 1]
      // A relative command is rewritten from an explicit start, so each sub-path stands alone.
      last.d += last.d ? command : `M${round(start[0])} ${round(start[1])} ${command}`
      last.points.push(current)
    }
  }
  return result
}

const ARROW_LENGTH = 9
const ARROW_HALF_WIDTH = 5
const ARROW_OVERSHOOT = 2.5

/**
 * A lime dashed line for the movement, ending in a solid arrow head. Poses write the head as a last
 * sub-path of two short lines (`m… l… l…`, wing, tip, wing); only its tip and direction are used, so
 * every arrow head has the same size and shape.
 */
function motion(d: string): string {
  const parts = subPaths(d)
  const head = parts.length > 1 && parts[parts.length - 1].points.length === 3 ? parts.pop() : undefined
  const shaft = parts.map((part) => part.d).join(' ')
  const line = `<path d="${shaft}" fill="none" class="s-accent" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 5.5"/>`
  if (!head) return line
  const [wingA, end, wingB] = head.points
  const [dx, dy] = [end[0] - (wingA[0] + wingB[0]) / 2, end[1] - (wingA[1] + wingB[1]) / 2]
  const length = Math.hypot(dx, dy) || 1
  const [ux, uy] = [dx / length, dy / length]
  // The head reaches a little past the line's end, so the last dash never pokes out of its point.
  const tip: Point = [end[0] + ux * ARROW_OVERSHOOT, end[1] + uy * ARROW_OVERSHOOT]
  const base: Point = [tip[0] - ux * ARROW_LENGTH, tip[1] - uy * ARROW_LENGTH]
  const corners: Point[] = [tip, [base[0] - uy * ARROW_HALF_WIDTH, base[1] + ux * ARROW_HALF_WIDTH], [base[0] + uy * ARROW_HALF_WIDTH, base[1] - ux * ARROW_HALF_WIDTH]]
  const points = corners.map(([x, y]) => `${round(x)},${round(y)}`).join(' ')
  return `${line}<polygon points="${points}" class="accent s-card" stroke-width="1.5" stroke-linejoin="round" paint-order="stroke"/>`
}

function drawEquipment(item: Equipment): string {
  switch (item.type) {
    case 'plate': {
      const [x, y] = item.at
      if (item.ghost) return `<circle cx="${x}" cy="${y}" r="22" fill="none" class="s-iron" stroke-width="2" stroke-dasharray="4 5" opacity="0.6"/>`
      return `<circle cx="${x}" cy="${y}" r="23" class="ironDark s-iron" stroke-width="3"/><circle cx="${x}" cy="${y}" r="14" fill="none" class="s-equipment" stroke-width="3"/><circle cx="${x}" cy="${y}" r="5" class="metal"/>`
    }
    case 'dumbbell': {
      const [x, y] = item.at
      const tone = item.far ? 'equipmentEdge' : 'metal'
      return rotated(
        item.at,
        item.angle,
        `<rect x="${x - 11}" y="${y - 2.5}" width="22" height="5" rx="2" class="${tone}"/><rect x="${x - 17}" y="${y - 9}" width="8" height="18" rx="2.5" class="ironDark s-${tone}" stroke-width="2"/><rect x="${x + 9}" y="${y - 9}" width="8" height="18" rx="2.5" class="ironDark s-${tone}" stroke-width="2"/>`,
      )
    }
    case 'kettlebell': {
      const [x, y] = item.at
      return `<path d="M${x - 7} ${y - 4} q0 -12 7 -12 q7 0 7 12" fill="none" class="s-metal" stroke-width="4" stroke-linecap="round"/><circle cx="${x}" cy="${y + 8}" r="12" class="ironDark s-iron" stroke-width="2.5"/>`
    }
    case 'bar':
      return `<line x1="${item.from[0]}" y1="${item.from[1]}" x2="${item.to[0]}" y2="${item.to[1]}" class="s-metal" stroke-width="5" stroke-linecap="round"/>`
    case 'cable':
      return `<line x1="${item.from[0]}" y1="${item.from[1]}" x2="${item.to[0]}" y2="${item.to[1]}" class="s-iron" stroke-width="2"/>`
    case 'pulley': {
      const [x, y] = item.at
      return `<circle cx="${x}" cy="${y}" r="7" class="ironDark s-iron" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="2" class="metal"/>`
    }
    case 'bench': {
      const [x, y] = item.at
      const height = item.height ?? 26
      const top = rotated(item.at, item.angle, `<rect x="${x}" y="${y - 11}" width="${item.width}" height="11" rx="5" class="equipment s-equipmentEdge" stroke-width="2"/>`)
      const legs = [x + 10, x + item.width - 18]
        .map((legX) => `<rect x="${legX}" y="${y}" width="8" height="${height}" rx="2" class="equipment"/><rect x="${legX - 8}" y="${y + height - 4}" width="24" height="5" rx="2" class="equipment"/>`)
        .join('')
      return legs + top
    }
    case 'pad': {
      const [x, y] = item.at
      return rotated(item.at, item.angle, `<rect x="${x}" y="${y}" width="${item.width}" height="${item.height}" rx="5" class="equipment s-equipmentEdge" stroke-width="2"/>`)
    }
    case 'frame': {
      const points = item.points.map(([x, y]) => `${x},${y}`).join(' ')
      return `<polyline points="${points}" fill="none" class="s-equipment" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`
    }
    case 'mat': {
      const [x, y] = item.at
      return `<rect x="${x}" y="${y - 4}" width="${item.width}" height="4" rx="2" class="equipment"/>`
    }
    case 'box': {
      const [x, y] = item.at
      return `<rect x="${x}" y="${y}" width="${item.width}" height="${item.height}" rx="4" class="equipment s-equipmentEdge" stroke-width="2"/>`
    }
    case 'ball': {
      const [x, y] = item.at
      return `<circle cx="${x}" cy="${y}" r="${item.radius ?? 12}" class="ironDark s-iron" stroke-width="2.5"/>`
    }
    case 'motion':
      return motion(item.d)
    case 'path':
      return `<line x1="${item.from[0]}" y1="${item.from[1]}" x2="${item.to[0]}" y2="${item.to[1]}" class="s-accent" stroke-width="2" stroke-dasharray="3 5" opacity="0.7"/>`
  }
}

function layerOf(item: Equipment): Layer {
  if (item.type === 'motion' || item.type === 'path') return 'front'
  return item.layer ?? (item.type === 'plate' || item.type === 'bench' || item.type === 'pad' || item.type === 'frame' || item.type === 'mat' || item.type === 'box' ? 'back' : 'front')
}

/** Every joint of the body, for finding where the person stands. */
function bodyPoints(body: Body): Point[] {
  const limbPoints = [body.near, body.far].flatMap((limbs) => (limbs ? [limbs.shoulder, limbs.elbow, limbs.hand, limbs.hip, limbs.knee, limbs.ankle] : []))
  return [body.head, body.neck, body.hip, ...limbPoints].filter((point): point is Point => point !== undefined)
}

/** The shadow sits just under the floor line and stays inside the tile. */
const SHADOW_DROP = 2
const SHADOW_HEIGHT = 3
const SHADOW_MIN_RADIUS = 34
const SHADOW_MAX_RADIUS = 66

/** The floor line and a soft shadow under the person, as wide as the pose. */
function ground(y: number, body: Body): string {
  const xs = bodyPoints(body).map(([x]) => x)
  const [left, right] = [Math.min(...xs), Math.max(...xs)]
  const radius = Math.max(SHADOW_MIN_RADIUS, Math.min(SHADOW_MAX_RADIUS, (right - left) / 2 + 14))
  const center = Math.max(24 + radius, Math.min(176 - radius, (left + right) / 2))
  return `<ellipse cx="${round(center)}" cy="${y + SHADOW_DROP}" rx="${round(radius)}" ry="${SHADOW_HEIGHT}" class="shadow"/><line x1="24" y1="${y}" x2="176" y2="${y}" class="s-floor" stroke-width="2" stroke-linecap="round"/>`
}

/** Front-view torso: a rounded shape from the two shoulders down to the two hips. */
function frontTorso(neck: Point, body: Body): string {
  const near = body.near.shoulder ?? [neck[0] + 15, neck[1] + 8]
  const far = body.far?.shoulder ?? [neck[0] - 15, neck[1] + 8]
  const nearHip = body.near.hip ?? [body.hip[0] + 9, body.hip[1]]
  const farHip = body.far?.hip ?? [body.hip[0] - 9, body.hip[1]]
  const points = [far, near, nearHip, farHip].map(([x, y]) => `${x},${y}`).join(' ')
  const outline = (width: number, color: ColorKey) => `<polygon points="${points}" class="${color} s-${color}" stroke-width="${width}" stroke-linejoin="round"/>`
  return outline(14 + EDGE, 'card') + outline(14, 'body')
}

function drawFrontBody(body: Body): string {
  const legs = [body.far, body.near].map((limbs) => { const parts = limbs ? leg(body.hip, { toes: 'front', ...limbs }, 'body') : undefined; return parts ? parts.thighEdge + parts.rest : '' }).join('')
  const arms = [body.far, body.near].map((limbs) => (limbs ? arm(limbs, 'arm') : '')).join('')
  return legs + frontTorso(body.neck, body) + head(body.head, body.neck) + arms
}

function layerDrawer(pose: Pose): (layer: Layer) => string {
  const equipment = pose.equipment ?? []
  return (layer) => equipment.filter((item) => layerOf(item) === layer).map(drawEquipment).join('')
}

function drawFrontPose(pose: Pose): string {
  const inLayer = layerDrawer(pose)
  return [pose.ground === undefined ? '' : ground(pose.ground, pose.body), inLayer('back'), inLayer('middle'), drawFrontBody(pose.body), inLayer('front')].join('')
}

function drawSidePose(pose: Pose): string {
  const { body } = pose
  const inLayer = layerDrawer(pose)
  const farLeg = body.far ? leg(body.hip, body.far, 'farLeg') : { thighEdge: '', rest: '' }
  const nearLeg = leg(body.hip, body.near, 'body')
  const isMerged = isHipMerged(body)
  return [
    pose.ground === undefined ? '' : ground(pose.ground, body),
    inLayer('back'),
    body.far ? arm(body.far, 'farArm') : '',
    farLeg.thighEdge + farLeg.rest,
    torso(body.neck, body.hip, isMerged ? nearLeg.thighEdge : ''),
    inLayer('middle'),
    (isMerged ? '' : nearLeg.thighEdge) + nearLeg.rest,
    head(body.head, body.neck),
    arm(body.near, 'arm'),
    inLayer('front'),
  ].join('')
}

/** One pose drawn in a 200×200 box, back to front. */
export function drawPose(pose: Pose): string {
  const parts = pose.view === 'front' ? drawFrontPose(pose) : drawSidePose(pose)
  if (!pose.scale || pose.scale === 1) return parts
  const [cx, cy] = [100, pose.ground ?? 100]
  return `<g transform="translate(${cx} ${cy}) scale(${pose.scale}) translate(${-cx} ${-cy})">${parts}</g>`
}

const frame = () => `<rect x="4.5" y="4.5" width="191" height="191" rx="16" class="card s-cardEdge"/>`

/** Start and end side by side, 400×200, as a standalone SVG file in the dark or the light colours. */
export function drawFigure(figure: Figure, variant: Variant = 'dark'): string {
  const [start, end] = figure.poses
  const drawing = `<g>${frame()}${drawPose(start)}</g><g transform="translate(200 0)">${frame()}${drawPose(end)}</g>`
  const body = shortenClasses(drawing)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200">${styleSheet(variant, body)}${body}</svg>\n`
}
