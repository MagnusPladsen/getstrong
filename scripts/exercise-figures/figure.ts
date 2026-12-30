/**
 * Builds GetStrong's exercise figures: the colours, the equipment and the layering of one pose, start
 * and end side by side. The person is drawn by body.ts from the joints of the pose, with the muscles
 * the exercise works filled in.
 * Poses live in scripts/exercise-figures/poses/<exerciseId>.json; see docs/exercise-figures.md.
 */

import { drawFrontBody, drawSideBody, frontGrips } from './body'
import { movingSegments, type Segment } from './moving'
import { TONES, TONE_EDGE, TONE_EDGE_WIDTH, tonesOf, type Tone, type Tones } from './tones'
import type { Point } from './geometry'
import type { MovingName } from './moving'

export type { Point }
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

/** A bone of an arm or a leg, on both sides of the body. */
export type Bone = 'upper arm' | 'forearm' | 'thigh' | 'shin'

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
  /** Side view only: the way the chest points on the page, for the rare pose where the knees do not show it. */
  chest?: 'right' | 'left' | 'up' | 'down'
  /** `under` paints the head over the near arm (both arms in a front view). The default is `over`: the arm is closer to the viewer. The build fails when head and arm then overlap. */
  nearArm?: 'over' | 'under'
  /** Front view only: `over` draws the thighs over the trunk and over the shins, for a seated person whose knees are closer to the viewer than the hips. */
  legs?: 'over'
  /** Bones that are drawn short in this pose because they point at the viewer. The build then accepts that they are shorter here than in the other pose. */
  foreshortened?: Bone[]
  body: Body
  equipment?: Equipment[]
}

export interface Figure {
  id: string
  /** The parts that move, only when the build works them out wrongly from the two poses (see moving.ts). An empty list: nothing is picked out. */
  moving?: MovingName[]
  poses: [Pose, Pose]
}

/**
 * True when a bone may be shorter in one pose than in the other: the pose with the shorter length marks
 * it as `foreshortened`. `sidedBone` is a bone with its side, such as `near upper arm`.
 */
export function isForeshortened(poses: readonly Pose[], sidedBone: string, first: number, second: number): boolean {
  const shorterPose = poses[first <= second ? 0 : 1]
  return (shorterPose?.foreshortened ?? []).some((bone) => sidedBone.endsWith(` ${bone}`))
}

/** The muscle ids of the exercise seed (`MUSCLES` in src/db/types.ts). */
export const MUSCLE_IDS = ['abdominals', 'abductors', 'adductors', 'biceps', 'calves', 'chest', 'forearms', 'glutes', 'hamstrings', 'lats', 'lower_back', 'middle_back', 'neck', 'quadriceps', 'shoulders', 'traps', 'triceps'] as const
export type MuscleId = (typeof MUSCLE_IDS)[number]
/** How hard an exercise works a muscle: `primary` is filled bright, `secondary` in a darker green. */
export type MuscleLevel = 'primary' | 'secondary'
/** The muscles to fill in on a figure. A muscle that is left out stays in the body grey. */
export type MuscleLevels = Partial<Record<MuscleId, MuscleLevel>>

export type Variant = 'dark' | 'light'

export type ColorKey = 'card' | 'cardEdge' | 'floor' | 'shadow' | 'body' | 'edge' | 'far' | 'farEdge' | 'still' | 'stillEdge' | 'farStill' | 'farStillEdge' | 'move' | 'moveEdge' | 'farMove' | 'farMoveEdge' | MuscleLevel | 'metal' | 'iron' | 'ironDark' | 'equipment' | 'equipmentEdge' | 'accent'

/**
 * Fixed colours, one set per variant. A figure is loaded as an image, so the app's theme colours cannot
 * reach inside it: each file brings its own tile, dark for dark themes and light for light themes.
 */
export const PALETTES: Record<Variant, Record<ColorKey, string>> = {
  dark: {
    card: '#161618',
    cardEdge: '#26262b',
    floor: '#2a2a2e',
    shadow: '#0b0b0c',
    body: '#3d3d43',
    edge: '#7c7c86',
    far: '#27272b',
    farEdge: '#4b4b53',
    still: '#313136',
    stillEdge: '#66666f',
    farStill: '#222226',
    farStillEdge: '#44444b',
    move: '#45454c',
    moveEdge: '#c4c4cc',
    farMove: '#2b2b30',
    farMoveEdge: '#70707a',
    primary: '#a3e635',
    secondary: '#4a6614',
    metal: '#a1a1aa',
    iron: '#71717a',
    ironDark: '#27272a',
    equipment: '#2d2d32',
    equipmentEdge: '#4d4d55',
    accent: '#a3e635',
  },
  light: {
    card: '#f4f4f5',
    cardEdge: '#e0e0e4',
    floor: '#cfcfd5',
    shadow: '#e2e2e6',
    body: '#d9d9de',
    edge: '#83838d',
    far: '#e7e7eb',
    farEdge: '#b4b4bc',
    still: '#dfdfe4',
    stillEdge: '#93939d',
    farStill: '#eaeaed',
    farStillEdge: '#b9b9c1',
    move: '#d3d3d9',
    moveEdge: '#3f3f48',
    farMove: '#e3e3e8',
    farMoveEdge: '#8a8a94',
    primary: '#15803d',
    secondary: '#82c796',
    metal: '#71717a',
    iron: '#8e8e98',
    ironDark: '#dcdce0',
    equipment: '#bdbdc6',
    equipmentEdge: '#9d9da7',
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
  edge: 'g',
  far: 'f',
  farEdge: 'fg',
  still: 't',
  stillEdge: 'tg',
  farStill: 'u',
  farStillEdge: 'ug',
  move: 'v',
  moveEdge: 'vg',
  farMove: 'w',
  farMoveEdge: 'wg',
  primary: 'p',
  secondary: 's',
  metal: 'm',
  iron: 'i',
  ironDark: 'id',
  equipment: 'e',
  equipmentEdge: 'ee',
  accent: 'x',
}

/** Short suffix of each tone, for its outline and seam classes. */
const TONE_SUFFIX: Record<Tone, string> = { body: '', far: 'f', still: 't', farStill: 'u', move: 'v', farMove: 'w' }
/**
 * Class for a shape with an outline around it, as on the app's muscle map: a stroke in the edge colour
 * of its tone, painted under the fill, so only its outer half shows. `o` for the plain body, `of`, `ot`, `ov`… for the other tones.
 */
const outlineClass = (tone: Tone) => `o${TONE_SUFFIX[tone]}`
/** Class for a thin line in the edge colour drawn on a part: the border between two muscles. */
const seamClass = (tone: Tone) => `q${TONE_SUFFIX[tone]}`
export const SEAM = 1

/** The rules a drawing really uses, so no file carries colours it never shows. */
function styleSheet(variant: Variant, drawing: string): string {
  const used = new Set([...drawing.matchAll(/class="([^"]+)"/g)].flatMap((match) => match[1].split(' ')))
  const rules = (Object.keys(CLASS_NAMES) as ColorKey[]).flatMap((key) => {
    const name = CLASS_NAMES[key]
    return [used.has(name) ? `.${name}{fill:${PALETTES[variant][key]}}` : '', used.has(`s-${name}`) ? `.s-${name}{stroke:${PALETTES[variant][key]}}` : '']
  })
  const edged = TONES.map((tone) => (used.has(outlineClass(tone)) ? `.${outlineClass(tone)}{stroke:${PALETTES[variant][TONE_EDGE[tone]]};stroke-width:${TONE_EDGE_WIDTH[tone]};stroke-linejoin:round;paint-order:stroke}` : ''))
  const seams = TONES.map((tone) => (used.has(seamClass(tone)) ? `.${seamClass(tone)}{fill:none;stroke:${PALETTES[variant][TONE_EDGE[tone]]};stroke-width:${SEAM};stroke-linecap:round}` : ''))
  return `<style>${rules.join('')}${edged.join('')}${seams.join('')}</style>`
}

/** Swaps the readable colour keys the drawing code writes in `class` for their short names. */
function shortenClasses(svg: string): string {
  const short = (token: string) => (token.startsWith('o-') ? outlineClass(token.slice(2) as Tone) : token.startsWith('q-') ? seamClass(token.slice(2) as Tone) : token.startsWith('s-') ? `s-${CLASS_NAMES[token.slice(2) as ColorKey]}` : CLASS_NAMES[token as ColorKey])
  return svg.replace(/class="([^"]+)"/g, (_match, tokens: string) => `class="${tokens.split(' ').map(short).join(' ')}"`)
}

const round = (value: number) => Math.round(value * 10) / 10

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
      return `<circle cx="${x}" cy="${y}" r="23" class="ironDark s-iron" stroke-width="3"/><circle cx="${x}" cy="${y}" r="15" fill="none" class="s-equipment" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="6.5" class="equipmentEdge s-ironDark" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="3" class="metal"/>`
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

function layerDrawer(pose: Pose): (layer: Layer) => string {
  const equipment = pose.equipment ?? []
  return (layer) => equipment.filter((item) => layerOf(item) === layer).map(drawEquipment).join('')
}

function drawFrontPose(pose: Pose, muscles: MuscleLevels, tones: Tones): string {
  const inLayer = layerDrawer(pose)
  return [pose.ground === undefined ? '' : ground(pose.ground, pose.body), inLayer('back'), inLayer('middle'), drawFrontBody(pose, muscles, tones), inLayer('front'), frontGrips(pose, tones)].join('')
}

function drawSidePose(pose: Pose, other: Pose | undefined, muscles: MuscleLevels, tones: Tones): string {
  const inLayer = layerDrawer(pose)
  const person = drawSideBody(pose, other, muscles, tones)
  return [pose.ground === undefined ? '' : ground(pose.ground, pose.body), inLayer('back'), person.behind, person.trunk, inLayer('middle'), person.front, person.top, inLayer('front'), person.grip].join('')
}

/**
 * One pose drawn in a 200×200 box, back to front. `other` is the figure's other pose: it settles which
 * way the person faces, and which side of a limb a muscle is on, when this pose's own limbs are straight.
 * `moving` are the parts that move in the exercise: they are picked out and the rest of the person is drawn weaker.
 */
export function drawPose(pose: Pose, other?: Pose, muscles: MuscleLevels = {}, scaleFloor = pose.ground, moving?: ReadonlySet<Segment>): string {
  const isFront = pose.view === 'front'
  const tones = tonesOf(moving, isFront)
  const parts = isFront ? drawFrontPose(pose, muscles, tones) : drawSidePose(pose, other, muscles, tones)
  if (!pose.scale || pose.scale === 1) return parts
  // `scaleFloor` is the floor a scaled pose shrinks toward: the pose's own, unless a part of it is drawn without its floor.
  const [cx, cy] = [100, scaleFloor ?? 100]
  return `<g transform="translate(${cx} ${cy}) scale(${pose.scale}) translate(${-cx} ${-cy})">${parts}</g>`
}

/** An element at least this long is worth writing once and pointing at the second time. */
const SHARE_MIN_LENGTH = 48

/**
 * The start and end pose often share most of the body (the legs in a curl, the trunk in a press).
 * A shape that appears twice is written once with an id and repeated with a `<use>`, which takes the
 * place and transform of the element it stands in for.
 */
function shareRepeats(svg: string): string {
  const counts = new Map<string, number>()
  const elements = svg.match(/<(?:path|circle|rect|line|polyline|ellipse)\b[^<>]*\/>/g) ?? []
  for (const element of elements) counts.set(element, (counts.get(element) ?? 0) + 1)
  const ids = new Map<string, string>()
  return svg.replace(/<(?:path|circle|rect|line|polyline|ellipse)\b[^<>]*\/>/g, (element) => {
    if (element.length < SHARE_MIN_LENGTH || (counts.get(element) ?? 0) < 2) return element
    const known = ids.get(element)
    if (known) return `<use href="#${known}"/>`
    const id = `u${ids.size.toString(36)}`
    ids.set(element, id)
    return element.replace(/^<(\w+)/, `<$1 id="${id}"`)
  })
}

const frame = () => `<rect x="4.5" y="4.5" width="191" height="191" rx="16" class="card s-cardEdge"/>`

/**
 * Start and end side by side, 400×200, as a standalone SVG file in the dark or the light colours.
 * `muscles` are the muscles the exercise works: they are filled in on the person in both poses.
 */
export function drawFigure(figure: Figure, variant: Variant = 'dark', muscles: MuscleLevels = {}): string {
  const [start, end] = figure.poses
  const moving = movingSegments(figure)
  const drawing = `<g>${frame()}${drawPose(start, end, muscles, start.ground, moving)}</g><g transform="translate(200 0)">${frame()}${drawPose(end, start, muscles, end.ground, moving)}</g>`
  const body = shareRepeats(shortenClasses(drawing))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200">${styleSheet(variant, body)}${body}</svg>\n`
}
