/**
 * Builds GetStrong's exercise figures: the colours, the equipment and the layering of one pose, start
 * and end side by side. The person is drawn by body.ts from the joints of the pose, with the muscles
 * the exercise works filled in.
 * Poses live in scripts/exercise-figures/poses/<exerciseId>.json; see docs/exercise-figures.md.
 */

import { LIT_CARRIER, drawFrontBody, drawSideBody, frontGrips } from './body'
import { cueOf, gearToneOf, type CueLevel, type GearTone, type PoseCue } from './cue'
import { CUE_EDGE_WIDTH, EDGE, HALO, LIT_EDGE_WIDTH, TONES, TONE_EDGE, isMovingTone, tonesOf, type Tone, type Tones } from './tones'
import type { Point } from './geometry'
import type { MovingName } from './moving'
import type { WideFit } from './layout'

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
  | { type: 'plate'; at: Point; layer?: Layer; ghost?: boolean; radius?: number }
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
  /** The strength of the cue, only when the level worked out from the share of the person that moves is too loud or too quiet for the exercise (see cue.ts). */
  cue?: CueLevel
  /** `wide` or `pair`, only when the build picks the wrong layout by itself (see layout.ts). */
  layout?: 'pair' | 'wide'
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

/** The colours of the equipment that change with what moves: each also has a `Move` and a `Still` shade. */
export const GEAR_KEYS = ['metal', 'iron', 'equipment', 'equipmentEdge'] as const
export type GearKey = (typeof GEAR_KEYS)[number]

export type ColorKey = 'card' | 'cardEdge' | 'floor' | 'shadow' | 'body' | 'edge' | 'far' | 'farEdge' | 'still' | 'stillEdge' | 'farStill' | 'farStillEdge' | 'move' | 'moveEdge' | 'farMove' | 'farMoveEdge' | 'halo' | MuscleLevel | GearKey | `${GearKey}Move` | `${GearKey}Still` | 'ironDark' | 'accent'

/**
 * Fixed colours, one set per variant. A figure is loaded as an image, so the app's theme colours cannot
 * reach inside it: each file brings its own tile, dark for dark themes and light for light themes.
 * `primary`, `secondary` and `accent` are the muscle colours of the default dark theme and of the light
 * sage theme (`muscleColors` in src/exercises/figure-colors.ts; a test keeps them equal). In any other
 * theme the app repaints those three in the theme's accent, see "Theme colours" in docs/exercise-figures.md.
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
    farEdge: '#525259',
    still: '#3b3b42',
    stillEdge: '#6b6b75',
    farStill: '#252529',
    farStillEdge: '#51515a',
    move: '#4a4a53',
    moveEdge: '#a6a6ae',
    farMove: '#29292e',
    farMoveEdge: '#7a7a82',
    halo: '#ffffff',
    primary: '#a3e635',
    secondary: '#476517',
    metal: '#a1a1aa',
    metalMove: '#bdbdc3',
    metalStill: '#93939d',
    iron: '#71717a',
    ironMove: '#93939c',
    ironStill: '#696972',
    ironDark: '#27272a',
    equipment: '#2d2d32',
    equipmentMove: '#34343a',
    equipmentStill: '#2b2b30',
    equipmentEdge: '#4d4d55',
    equipmentEdgeMove: '#777780',
    equipmentEdgeStill: '#4a4a52',
    accent: '#a3e635',
  },
  light: {
    card: '#f4f4f5',
    cardEdge: '#e0e0e4',
    floor: '#cfcfd5',
    shadow: '#e2e2e6',
    body: '#d9d9de',
    edge: '#83838d',
    far: '#e5e5e9',
    farEdge: '#9d9da7',
    still: '#dadae0',
    stillEdge: '#898993',
    farStill: '#e5e5e9',
    farStillEdge: '#9d9da7',
    move: '#d1d1d8',
    moveEdge: '#55555c',
    farMove: '#e3e3e8',
    farMoveEdge: '#84848e',
    halo: '#18181b',
    primary: '#15803d',
    secondary: '#91c3a4',
    metal: '#71717a',
    metalMove: '#585861',
    metalStill: '#808089',
    iron: '#8e8e98',
    ironMove: '#75757f',
    ironStill: '#9999a3',
    ironDark: '#dcdce0',
    equipment: '#bdbdc6',
    equipmentMove: '#b7b7c0',
    equipmentStill: '#c1c1c9',
    equipmentEdge: '#9d9da7',
    equipmentEdgeMove: '#797983',
    equipmentEdgeStill: '#a0a0aa',
    accent: '#15803d',
  },
}

/**
 * The colours of the parts that move when little of the person moves: the smaller the moving part,
 * the stronger its outline, by a small step each. The fill stays the same: a lighter one would swallow
 * a secondary muscle. All of them stay mid greys, at most 2.8:1 from the outline of a still part
 * (`MAX_CUE_CONTRAST` in contrast.ts): the lit muscle is the first thing the eye finds, and the person
 * reads as one body.
 */
export const CUE_PALETTES: Record<Variant, Record<CueLevel, Partial<Record<ColorKey, string>>>> = {
  dark: {
    broad: {},
    small: { moveEdge: '#aaaab2', farMoveEdge: '#7d7d85' },
    spot: { moveEdge: '#b0b0b7', farMoveEdge: '#83838b' },
  },
  light: {
    broad: {},
    small: { moveEdge: '#53535a', farMoveEdge: '#82828b' },
    spot: { moveEdge: '#505056', farMoveEdge: '#7e7e88' },
  },
}

/** The colour of a key in a figure whose cue has the given level. */
export function colorOf(variant: Variant, key: ColorKey, level: CueLevel = 'broad'): string {
  return CUE_PALETTES[variant][level][key] ?? PALETTES[variant][key]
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
  halo: 'h',
  primary: 'p',
  secondary: 's',
  metal: 'm',
  metalMove: 'mv',
  metalStill: 'mt',
  iron: 'i',
  ironMove: 'iv',
  ironStill: 'it',
  ironDark: 'id',
  equipment: 'e',
  equipmentMove: 'ev',
  equipmentStill: 'et',
  equipmentEdge: 'ee',
  equipmentEdgeMove: 'eev',
  equipmentEdgeStill: 'eet',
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
function styleSheet(variant: Variant, drawing: string, level: CueLevel): string {
  const used = new Set([...drawing.matchAll(/class="([^"]+)"/g)].flatMap((match) => match[1].split(' ')))
  const rules = (Object.keys(CLASS_NAMES) as ColorKey[]).flatMap((key) => {
    const name = CLASS_NAMES[key]
    return [used.has(name) ? `.${name}{fill:${colorOf(variant, key, level)}}` : '', used.has(`s-${name}`) ? `.s-${name}{stroke:${colorOf(variant, key, level)}}` : '']
  })
  const widthOf = (tone: Tone) => (isMovingTone(tone) ? CUE_EDGE_WIDTH[level] : EDGE)
  const edged = TONES.map((tone) => (used.has(outlineClass(tone)) ? `.${outlineClass(tone)}{stroke:${colorOf(variant, TONE_EDGE[tone], level)};stroke-width:${widthOf(tone)};stroke-linejoin:round;paint-order:stroke}` : ''))
  const seams = TONES.map((tone) => (used.has(seamClass(tone)) ? `.${seamClass(tone)}{fill:none;stroke:${colorOf(variant, TONE_EDGE[tone], level)};stroke-width:${SEAM};stroke-linecap:round}` : ''))
  const litEdge = level === 'broad' && used.has(LIT_CLASS) ? `.${LIT_CLASS}{stroke-width:${LIT_EDGE_WIDTH}}` : ''
  const halo = HALO[level]
  const glow = halo && used.has(HALO_CLASS) ? `.${HALO_CLASS}{fill:none;stroke:${colorOf(variant, 'halo', level)};stroke-width:${halo.width};stroke-linejoin:round;opacity:${halo.opacity[variant]}}` : ''
  return `<style>${rules.join('')}${edged.join('')}${litEdge}${seams.join('')}${glow}</style>`
}

/** Swaps the readable colour keys the drawing code writes in `class` for their short names. */
function shortenClasses(svg: string): string {
  const short = (token: string) => (token === HALO_CLASS ? token : token === LIT_CARRIER ? LIT_CLASS : token.startsWith('o-') ? outlineClass(token.slice(2) as Tone) : token.startsWith('q-') ? seamClass(token.slice(2) as Tone) : token.startsWith('s-') ? `s-${CLASS_NAMES[token.slice(2) as ColorKey]}` : CLASS_NAMES[token as ColorKey])
  return svg.replace(/class="([^"]+)"/g, (_match, tokens: string) => `class="${tokens.split(' ').map(short).join(' ')}"`)
}

const round = (value: number) => Math.round(value * 10) / 10

/** Class of the soft halo behind a small part that moves. */
const HALO_CLASS = 'hl'
/** Class of the outline of a moving part that carries a lit muscle. */
const LIT_CLASS = 'k'

/**
 * Puts a soft halo behind every near part that moves, when the cue of the figure has one: a second
 * copy of the part's shape, drawn as a wide faint line just under it. Far-side parts get none.
 */
function haloed(drawing: string, level: CueLevel): string {
  if (!HALO[level]) return drawing
  return drawing.replace(/<path d="([^"]+)" class="\w+ o-move(?: lit)?"\/>/g, (part, data: string) => `<path d="${data}" class="${HALO_CLASS}"/>${part}`)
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
const ARROW_LINE_WIDTH = 2.5
/** The arrow of a `spot` cue is drawn this much larger: the part it belongs to is only a few px wide in the small preview. */
const SPOT_ARROW_SCALE = 1.2

/**
 * A lime dashed line for the movement, ending in a solid arrow head. Poses write the head as a last
 * sub-path of two short lines (`m… l… l…`, wing, tip, wing); only its tip and direction are used, so
 * every arrow head has the same size and shape.
 */
function motion(d: string, level: CueLevel = 'broad'): string {
  const size = level === 'spot' ? SPOT_ARROW_SCALE : 1
  const parts = subPaths(d)
  const head = parts.length > 1 && parts[parts.length - 1].points.length === 3 ? parts.pop() : undefined
  const shaft = parts.map((part) => part.d).join(' ')
  const line = `<path d="${shaft}" fill="none" class="s-accent" stroke-width="${round(ARROW_LINE_WIDTH * size)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 5.5"/>`
  if (!head) return line
  const [wingA, end, wingB] = head.points
  const [dx, dy] = [end[0] - (wingA[0] + wingB[0]) / 2, end[1] - (wingA[1] + wingB[1]) / 2]
  const length = Math.hypot(dx, dy) || 1
  const [ux, uy] = [dx / length, dy / length]
  // The head reaches a little past the line's end, so the last dash never pokes out of its point.
  const tip: Point = [end[0] + ux * ARROW_OVERSHOOT, end[1] + uy * ARROW_OVERSHOOT]
  const [long, half] = [ARROW_LENGTH * size, ARROW_HALF_WIDTH * size]
  const base: Point = [tip[0] - ux * long, tip[1] - uy * long]
  const corners: Point[] = [tip, [base[0] - uy * half, base[1] + ux * half], [base[0] + uy * half, base[1] - ux * half]]
  const points = corners.map(([x, y]) => `${round(x)},${round(y)}`).join(' ')
  return `${line}<polygon points="${points}" class="accent s-card" stroke-width="1.5" stroke-linejoin="round" paint-order="stroke"/>`
}

/** A full-size plate, and where the ring on it sits as a share of the radius. A pose may ask for a smaller plate with `radius`. */
export const PLATE_RADIUS = 23
const PLATE_RING = 15 / 23

/** Width of the outline around a pad, a bench top or a box, and around a machine lever that moves. */
const GEAR_EDGE = 2
const MOVING_GEAR_EDGE = 2.3
const FRAME_WIDTH = 6
/** The outline of a lever that moves is quieter than a limb's: a lever is long, and the person comes first. */
const FRAME_EDGE = 1.4

/**
 * One piece of equipment. `tone` picks its shade: what moves between the two poses (a barbell, a
 * handle, a machine lever) is drawn brighter with a stronger outline, what stays (a bench, a rack)
 * a step dimmer; `plain` when the figure picks nothing out.
 */
function drawEquipment(item: Equipment, tone: GearTone = 'plain', level: CueLevel = 'broad'): string {
  const shade = (key: GearKey): ColorKey => (tone === 'plain' ? key : tone === 'move' ? `${key}Move` : `${key}Still`)
  const edge = tone === 'move' ? MOVING_GEAR_EDGE : GEAR_EDGE
  switch (item.type) {
    case 'plate': {
      const [x, y] = item.at
      const radius = item.radius ?? PLATE_RADIUS
      if (item.ghost) return `<circle cx="${x}" cy="${y}" r="${radius - 1}" fill="none" class="s-iron" stroke-width="2" stroke-dasharray="4 5" opacity="0.6"/>`
      // The ring on the plate keeps its share of the radius; the hub and the bar end are the same on every plate.
      return `<circle cx="${x}" cy="${y}" r="${radius}" class="ironDark s-${shade('iron')}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${round(radius * PLATE_RING)}" fill="none" class="s-${shade('equipment')}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="6.5" class="${shade('equipmentEdge')} s-ironDark" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="3" class="${shade('metal')}"/>`
    }
    case 'dumbbell': {
      const [x, y] = item.at
      const color = item.far ? shade('equipmentEdge') : shade('metal')
      return rotated(
        item.at,
        item.angle,
        `<rect x="${x - 11}" y="${y - 2.5}" width="22" height="5" rx="2" class="${color}"/><rect x="${x - 17}" y="${y - 9}" width="8" height="18" rx="2.5" class="ironDark s-${color}" stroke-width="2"/><rect x="${x + 9}" y="${y - 9}" width="8" height="18" rx="2.5" class="ironDark s-${color}" stroke-width="2"/>`,
      )
    }
    case 'kettlebell': {
      const [x, y] = item.at
      return `<path d="M${x - 7} ${y - 4} q0 -12 7 -12 q7 0 7 12" fill="none" class="s-${shade('metal')}" stroke-width="4" stroke-linecap="round"/><circle cx="${x}" cy="${y + 8}" r="12" class="ironDark s-${shade('iron')}" stroke-width="2.5"/>`
    }
    case 'bar':
      return `<line x1="${item.from[0]}" y1="${item.from[1]}" x2="${item.to[0]}" y2="${item.to[1]}" class="s-${shade('metal')}" stroke-width="5" stroke-linecap="round"/>`
    case 'cable':
      return `<line x1="${item.from[0]}" y1="${item.from[1]}" x2="${item.to[0]}" y2="${item.to[1]}" class="s-${shade('iron')}" stroke-width="2"/>`
    case 'pulley': {
      const [x, y] = item.at
      return `<circle cx="${x}" cy="${y}" r="7" class="ironDark s-${shade('iron')}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="2" class="${shade('metal')}"/>`
    }
    case 'bench': {
      const [x, y] = item.at
      const height = item.height ?? 26
      const top = rotated(item.at, item.angle, `<rect x="${x}" y="${y - 11}" width="${item.width}" height="11" rx="5" class="${shade('equipment')} s-${shade('equipmentEdge')}" stroke-width="${edge}"/>`)
      const legs = [x + 10, x + item.width - 18]
        .map((legX) => `<rect x="${legX}" y="${y}" width="8" height="${height}" rx="2" class="${shade('equipment')}"/><rect x="${legX - 8}" y="${y + height - 4}" width="24" height="5" rx="2" class="${shade('equipment')}"/>`)
        .join('')
      return legs + top
    }
    case 'pad': {
      const [x, y] = item.at
      return rotated(item.at, item.angle, `<rect x="${x}" y="${y}" width="${item.width}" height="${item.height}" rx="5" class="${shade('equipment')} s-${shade('equipmentEdge')}" stroke-width="${edge}"/>`)
    }
    case 'frame': {
      const points = item.points.map(([x, y]) => `${x},${y}`).join(' ')
      const line = (color: ColorKey, width: number) => `<polyline points="${points}" fill="none" class="s-${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
      // A lever that moves gets an outline, as the pads have: a wider line under it.
      return tone === 'move' ? line('iron', FRAME_WIDTH + FRAME_EDGE) + line('equipmentMove', FRAME_WIDTH - FRAME_EDGE) : line(shade('equipment'), FRAME_WIDTH)
    }
    case 'mat': {
      const [x, y] = item.at
      return `<rect x="${x}" y="${y - 4}" width="${item.width}" height="4" rx="2" class="${shade('equipment')}"/>`
    }
    case 'box': {
      const [x, y] = item.at
      return `<rect x="${x}" y="${y}" width="${item.width}" height="${item.height}" rx="4" class="${shade('equipment')} s-${shade('equipmentEdge')}" stroke-width="${edge}"/>`
    }
    case 'ball': {
      const [x, y] = item.at
      return `<circle cx="${x}" cy="${y}" r="${item.radius ?? 12}" class="ironDark s-${shade('iron')}" stroke-width="2.5"/>`
    }
    case 'motion':
      return motion(item.d, level)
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

/** The floor line runs from here to here in a square tile. */
const FLOOR: [number, number] = [24, 176]
/** In a wide tile the floor line ends this far (tile px) inside the tile's sides, and the shadow may be as long as the person. */
const WIDE_FLOOR_INSET = 16
const WIDE_SHADOW_MAX_RADIUS = 110

/** The floor line and a soft shadow under the person, as wide as the pose. `floor` is where the line starts and ends. */
function ground(y: number, body: Body, floor: [number, number] = FLOOR, maxRadius = SHADOW_MAX_RADIUS): string {
  const xs = bodyPoints(body).map(([x]) => x)
  const [left, right] = [Math.min(...xs), Math.max(...xs)]
  const radius = Math.max(SHADOW_MIN_RADIUS, Math.min(maxRadius, (floor[1] - floor[0]) / 2, (right - left) / 2 + 14))
  const center = Math.max(floor[0] + radius, Math.min(floor[1] - radius, (left + right) / 2))
  return `<ellipse cx="${round(center)}" cy="${y + SHADOW_DROP}" rx="${round(radius)}" ry="${SHADOW_HEIGHT}" class="shadow"/><line x1="${round(floor[0])}" y1="${y}" x2="${round(floor[1])}" y2="${y}" class="s-floor" stroke-width="2" stroke-linecap="round"/>`
}

/** The floor of a pose: the usual one, or the one that spans a wide tile once the pose is fitted to it. */
function floorOf(pose: Pose, fit?: WideFit): string {
  if (pose.ground === undefined) return ''
  if (!fit) return ground(pose.ground, pose.body)
  const inTile = (x: number) => (x - fit.dx) / fit.scale
  return ground(pose.ground, pose.body, [inTile(WIDE_FLOOR_INSET), inTile(WIDE_WIDTH - WIDE_FLOOR_INSET)], WIDE_SHADOW_MAX_RADIUS)
}

function layerDrawer(pose: Pose, cue?: PoseCue): (layer: Layer) => string {
  const equipment = pose.equipment ?? []
  return (layer) => equipment.map((item, index) => (layerOf(item) === layer ? drawEquipment(item, gearToneOf(cue, index), cue?.level) : '')).join('')
}

function drawFrontPose(pose: Pose, muscles: MuscleLevels, tones: Tones, cue?: PoseCue, fit?: WideFit): string {
  const inLayer = layerDrawer(pose, cue)
  const glow = (drawing: string) => haloed(drawing, cue?.level ?? 'broad')
  // The hands that are drawn again over a handle get no second halo.
  return [floorOf(pose, fit), inLayer('back'), inLayer('middle'), glow(drawFrontBody(pose, muscles, tones)), inLayer('front'), frontGrips(pose, tones)].join('')
}

function drawSidePose(pose: Pose, other: Pose | undefined, muscles: MuscleLevels, tones: Tones, cue?: PoseCue, fit?: WideFit): string {
  const inLayer = layerDrawer(pose, cue)
  const glow = (drawing: string) => haloed(drawing, cue?.level ?? 'broad')
  const person = drawSideBody(pose, other, muscles, tones)
  return [floorOf(pose, fit), inLayer('back'), glow(person.behind), glow(person.trunk), inLayer('middle'), glow(person.front), glow(person.top), inLayer('front'), person.grip].join('')
}

/**
 * One pose drawn in a 200×200 box, back to front. `other` is the figure's other pose: it settles which
 * way the person faces, and which side of a limb a muscle is on, when this pose's own limbs are straight.
 * `cue` says what moves in the exercise: those parts and pieces of equipment are picked out and the rest is drawn weaker.
 * `fit` places the pose in a wide tile (see layout.ts): the pose's own `scale`, which fits it to a square tile, is then left out.
 */
export function drawPose(pose: Pose, other?: Pose, muscles: MuscleLevels = {}, scaleFloor = pose.ground, cue?: PoseCue, fit?: WideFit): string {
  const isFront = pose.view === 'front'
  const tones = tonesOf(cue?.segments, isFront)
  const parts = isFront ? drawFrontPose(pose, muscles, tones, cue, fit) : drawSidePose(pose, other, muscles, tones, cue, fit)
  if (fit) return `<g transform="translate(${round(fit.dx)} ${round(fit.dy)}) scale(${Math.round(fit.scale * 1000) / 1000})">${parts}</g>`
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

/** A tile of a figure: 200 px wide, and as high in a pair, half as high in a wide figure. */
export const WIDE_TILE = { width: 200, height: 100 }
const { width: WIDE_WIDTH, height: WIDE_HEIGHT } = WIDE_TILE
const frame = (height = 200) => `<rect x="4.5" y="4.5" width="191" height="${height - 9}" rx="16" class="card s-cardEdge"/>`

/**
 * Start and end side by side, 400×200, as a standalone SVG file in the dark or the light colours.
 * `muscles` are the muscles the exercise works: they are filled in on the person in both poses.
 * With `fit` (from `wideFitOf` in layout.ts) the figure is wide: 200×200, two tiles of 200×100, the start above the end.
 */
export function drawFigure(figure: Figure, variant: Variant = 'dark', muscles: MuscleLevels = {}, fit?: WideFit): string {
  const [start, end] = figure.poses
  const cue = cueOf(figure)
  const tile = fit ? frame(WIDE_HEIGHT) : frame()
  const drawing = `<g>${tile}${drawPose(start, end, muscles, start.ground, cue.poses[0], fit)}</g><g transform="translate(${fit ? `0 ${WIDE_HEIGHT}` : '200 0'})">${tile}${drawPose(end, start, muscles, end.ground, cue.poses[1], fit)}</g>`
  const body = shareRepeats(shortenClasses(drawing))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fit ? `${WIDE_WIDTH} ${2 * WIDE_HEIGHT}` : '400 200'}">${styleSheet(variant, body, cue.level)}${body}</svg>\n`
}
