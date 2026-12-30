/**
 * Draws the person in an exercise figure from the pose's joints: a flat, athletic body with a deep rib
 * cage, a waist, glutes, a shoulder cap the arm grows out of, shaped limbs, shorts and shoes.
 * Everything here is worked out from the joint positions, so a pose never describes the body itself.
 */

import type { Body, ColorKey, Equipment, Limbs, Pose, Toes } from './figure'
import { Pen, add, circleData, cross, cubicStart, distance, distanceToSegment, dot, jointAngle, loopData, mix, normal, place, reversed, smoothLoop, sub, times, unit } from './geometry'
import type { Cubic, Point } from './geometry'

/** +1 or -1: which side of a line something lies on. */
type Side = 1 | -1

/**
 * Shapes of one colour with a dark edge so overlapping parts stay readable. They share one element, so
 * all the edges are painted before any fill: where two of them meet there is no line between them.
 */
export function outlined(shapes: string[], color: ColorKey): string {
  const data = shapes.join('')
  return data ? `<path d="${data}" class="${color} outline"/>` : ''
}

// ---------------------------------------------------------------------------------------------------
// Limb parts
// ---------------------------------------------------------------------------------------------------

/**
 * The outline of one limb part. `rootRadius` and `tipRadius` are half the width at its two joints.
 * Each side is one curve between them, bent by two control points given as [distance along the part
 * (0–1), distance out from the bone in px]. `flex` is the side the joint below folds toward (biceps,
 * hamstring, calf); `extend` is the other (triceps, quad, shin bone).
 */
interface Profile {
  rootRadius: number
  tipRadius: number
  flex: [number, number, number, number]
  extend: [number, number, number, number]
}

/** Biceps on one side, a fuller triceps on the other. */
const UPPER_ARM: Profile = { rootRadius: 6, tipRadius: 4.5, flex: [0.35, 5.6, 0.6, 7.2], extend: [0.3, 7.4, 0.7, 4.6] }
/**
 * The deltoid: a rounded cap centred on the shoulder joint that tapers to a point down the upper arm.
 * It is drawn over the arm with its own dark edge, so the arm grows out of it and it turns with the arm.
 */
const SHOULDER_CAP: Profile = { rootRadius: 7.6, tipRadius: 2, flex: [0.45, 7.4, 0.85, 2.6], extend: [0.5, 8.6, 0.85, 2.8] }
/** How far down the upper arm the cap reaches. */
const CAP_LENGTH = 0.46
/** Thick below the elbow, thin at the wrist. */
const FOREARM: Profile = { rootRadius: 4.5, tipRadius: 3.1, flex: [0.3, 6.6, 0.62, 3.0], extend: [0.3, 5.6, 0.7, 3.2] }
/** Quad sweep in front, a flatter hamstring behind. */
const THIGH: Profile = { rootRadius: 9.6, tipRadius: 6.2, flex: [0.4, 10.0, 0.75, 6.0], extend: [0.38, 12.2, 0.8, 6.4] }
/** Calf high on the back of the lower leg, a nearly straight shin in front. */
const SHIN: Profile = { rootRadius: 6.2, tipRadius: 3.8, flex: [0.26, 10.8, 0.62, 3.0], extend: [0.35, 6.0, 0.7, 4.1] }
/** Seen from the front a limb is the same on both sides. */
const FRONT_UPPER_ARM: Profile = { rootRadius: 7, tipRadius: 4.5, flex: [0.3, 7, 0.6, 5.2], extend: [0.3, 8.6, 0.62, 4.4] }
const FRONT_THIGH: Profile = { rootRadius: 9.2, tipRadius: 6.2, flex: [0.4, 10.0, 0.78, 6.0], extend: [0.36, 11.6, 0.8, 6.2] }
const FRONT_SHIN: Profile = { rootRadius: 6.2, tipRadius: 3.8, flex: [0.28, 8.6, 0.62, 3.4], extend: [0.28, 9.0, 0.64, 3.4] }

/** A limb part placed between two joints: its two side curves, each running from root to tip. */
interface Part {
  root: Point
  tip: Point
  profile: Profile
  /** The curve on the `normal` side of root→tip, and the one on the other side. */
  sides: [Cubic, Cubic]
  isDot: boolean
}

/** Shorter than this, a limb part points at the viewer and is drawn as a disc. */
const DOT_LENGTH = 1

function part(root: Point, tip: Point, profile: Profile, flexSide: Side): Part {
  const span = distance(root, tip)
  const axis = unit(sub(tip, root), [0, 1])
  const curve = (side: Side, [along1, out1, along2, out2]: Profile['flex']): Cubic => [
    place(root, axis, 0, side * profile.rootRadius),
    place(root, axis, along1 * span, side * out1),
    place(root, axis, along2 * span, side * out2),
    place(root, axis, span, side * profile.tipRadius),
  ]
  return {
    root,
    tip,
    profile,
    sides: [curve(1, flexSide === 1 ? profile.flex : profile.extend), curve(-1, flexSide === 1 ? profile.extend : profile.flex)],
    isDot: span < DOT_LENGTH,
  }
}

/** The whole part as a closed shape with round ends. */
function partData({ root, profile, sides, isDot }: Part): string {
  if (isDot) return circleData(root, Math.max(profile.rootRadius, profile.tipRadius))
  const [first, second] = sides
  return new Pen().move(first[0]).cubic(first).arc(profile.tipRadius, second[3], 0).cubic(reversed(second)).arc(profile.rootRadius, first[0], 0).close().toString()
}

/** Curve parameter where a side curve of a part has run `share` of the way from root to tip. */
function parameterAt(curve: Cubic, origin: Point, axis: Point, target: number): number {
  let [low, high] = [0, 1]
  for (let pass = 0; pass < 24; pass += 1) {
    const middle = (low + high) / 2
    const end = cubicStart(curve, middle)[3]
    if (dot(sub(end, origin), axis) < target) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** The root end of a part, cut straight across `share` of the way down: the leg of the shorts. */
function partStartData({ root, tip, profile, sides, isDot }: Part, share: number): string {
  if (isDot) return circleData(root, profile.rootRadius)
  const axis = unit(sub(tip, root), [0, 1])
  const target = distance(root, tip) * share
  const [first, second] = sides.map((curve) => cubicStart(curve, parameterAt(curve, root, axis, target)))
  return new Pen().move(first[0]).cubic(first).line(second[3]).cubic(reversed(second)).arc(profile.rootRadius, first[0], 0).close().toString()
}

/** A joint straighter than this (degrees) does not say which way it bends. */
const STRAIGHT_ANGLE = 166

/** The side of root→joint that `tip` folds toward, or `fallback` when the limb is straight. */
function foldSide(root: Point, joint: Point, tip: Point, fallback: Side): Side {
  if (jointAngle(root, joint, tip) > STRAIGHT_ANGLE) return fallback
  return cross(sub(joint, root), sub(tip, joint)) >= 0 ? 1 : -1
}

/** A joint folded tighter than this (degrees) gets a dark crease line. */
const CREASE_ANGLE = 100

// ---------------------------------------------------------------------------------------------------
// Hands and feet
// ---------------------------------------------------------------------------------------------------

const FIST_HALF = 4.6
const FIST_CORNER = 3.2

/** A closed fist: a rounded square turned to follow the forearm. */
function fistData(center: Point, axis: Point): string {
  const reach = FIST_HALF - FIST_CORNER
  const corner = (along: number, across: number) => place(center, axis, along, across)
  const pen = new Pen().move(corner(-reach, FIST_HALF))
  pen.line(corner(reach, FIST_HALF)).arc(FIST_CORNER, corner(FIST_HALF, reach), 0)
  pen.line(corner(FIST_HALF, -reach)).arc(FIST_CORNER, corner(reach, -FIST_HALF), 0)
  pen.line(corner(-reach, -FIST_HALF)).arc(FIST_CORNER, corner(-FIST_HALF, -reach), 0)
  pen.line(corner(-FIST_HALF, reach)).arc(FIST_CORNER, corner(-reach, FIST_HALF), 0)
  return pen.close().toString()
}

/** A relaxed open hand: a mitten that carries on from the wrist. */
function mittenData(wrist: Point, axis: Point): string {
  const loop = smoothLoop([place(wrist, axis, -1, 3.1), place(wrist, axis, 4.5, 4.3), place(wrist, axis, 10, 3.2), place(wrist, axis, 11.6, 0), place(wrist, axis, 10, -3.2), place(wrist, axis, 4.5, -4.3), place(wrist, axis, -1, -3.1)])
  return loopData(loop)
}

/** A hand planted on the floor: flat, fingers pointing the way the person faces. */
function flatHandData(wrist: Point, floor: number, direction: Side): string {
  const [top, bottom] = [floor - 5.4, floor - 0.8]
  const [back, front] = [wrist[0] - 4.2 * direction, wrist[0] + 9.5 * direction]
  const radius = (bottom - top) / 2
  const sweep = direction === 1 ? 1 : 0
  return new Pen().move([back, top]).line([front, top]).arc(radius, [front, bottom], sweep).line([back, bottom]).arc(radius, [back, top], sweep).close().toString()
}

/** How close (px) a hand has to be to a piece of equipment to count as holding it. */
const GRIP_REACH = 9
const BAR_REACH = 6
const FLOOR_REACH = 9

/** Whether a hand at `hand` is holding something; `inFront` only counts things drawn over the person. */
function isHolding(hand: Point, equipment: Equipment[], inFront = false): boolean {
  return equipment.some((item) => {
    const isOver = item.type !== 'plate' && (item as { layer?: string }).layer !== 'back' && (item as { layer?: string }).layer !== 'middle'
    if (inFront && !isOver) return false
    if (item.type === 'plate') return !item.ghost && distance(hand, item.at) < GRIP_REACH
    if (item.type === 'dumbbell' || item.type === 'kettlebell') return distance(hand, item.at) < GRIP_REACH
    if (item.type === 'bar') return distanceToSegment(hand, item.from, item.to) < BAR_REACH
    if (item.type === 'cable') return distance(hand, item.to) < BAR_REACH || distance(hand, item.from) < BAR_REACH
    return false
  })
}

interface HandContext {
  equipment: Equipment[]
  floor?: number
  /** Which way the person faces across the page, for a hand flat on the floor. */
  direction: Side
}

/** The hand at the end of an arm, and whether it is a fist around something drawn over the person. */
function hand(limbs: Limbs, context: HandContext): { data: string; isOver: boolean } {
  const wrist = limbs.hand as Point
  const axis = unit(sub(wrist, limbs.elbow as Point), [0, 1])
  if (limbs.fist) {
    const knuckleAxis = unit(sub(limbs.fist, wrist), axis)
    const palm = new Pen().move(place(wrist, knuckleAxis, 0, 3.2)).line(place(limbs.fist, knuckleAxis, 0, 3.6)).line(place(limbs.fist, knuckleAxis, 0, -3.6)).line(place(wrist, knuckleAxis, 0, -3.2)).close().toString()
    return { data: palm + fistData(limbs.fist, knuckleAxis), isOver: false }
  }
  if (isHolding(wrist, context.equipment)) return { data: fistData(place(wrist, axis, 1, 0), axis), isOver: isHolding(wrist, context.equipment, true) }
  if (context.floor !== undefined && context.floor - wrist[1] < FLOOR_REACH && context.floor - wrist[1] > 0 && axis[1] > 0.5) return { data: flatHandData(wrist, context.floor, context.direction), isOver: false }
  return { data: mittenData(wrist, axis), isOver: false }
}

interface ShoeColors {
  upper: ColorKey
  sole: ColorKey
}

/** A trainer seen from the side: heel, collar at the ankle, toe box, and a sole in a second colour. */
function shoe(ankle: Point, toes: Toes, colors: ShoeColors, footAngle = 0): string {
  if (toes === 'none') return ''
  const [x, y] = ankle
  if (toes === 'front') {
    return `<path d="M${x - 6.5} ${y + 6.5}v-6q0-4.5 4.5-4.5h4q4.5 0 4.5 4.5v6z" class="${colors.upper} outline"/><rect x="${x - 7.5}" y="${y + 6}" width="15" height="2.8" rx="1.4" class="${colors.sole}"/>`
  }
  const k = toes === 'left' ? -1 : 1
  const upper = `M${x - 6.6 * k} ${y + 6.4}c${-0.6 * k}-5 ${0.4 * k}-9.6 ${4.4 * k}-10.4h${5.4 * k}c${3 * k} 2.6 ${6.6 * k} 4.3 ${10.6 * k} 5.3c${4.6 * k} 1.1 ${7.2 * k} 2.5 ${7.6 * k} 5.1z`
  const sole = `M${x - 7.2 * k} ${y + 6}h${28.4 * k}q${1.6 * k} 0 ${1.6 * k} 1.4t${-1.6 * k} 1.4h${-28.4 * k}q${-1.2 * k} 0 ${-1.2 * k}-1.4t${1.2 * k}-1.4z`
  const shapes = `<path d="${tidy(upper)}" class="${colors.upper} outline"/><path d="${tidy(sole)}" class="${colors.sole}"/>`
  const turn = toes === 'up' ? -90 : footAngle * k
  return turn ? `<g transform="rotate(${turn} ${x} ${y})">${shapes}</g>` : shapes
}

/** Rounds the numbers in hand-written path data and drops needless characters. */
function tidy(data: string): string {
  return data.replace(/-?\d*\.?\d+(?:e-?\d+)?/g, (value) => String(Math.round(Number(value) * 10) / 10).replace(/^(-?)0\./, '$1.')).replace(/ -/g, '-')
}

// ---------------------------------------------------------------------------------------------------
// Arms and legs
// ---------------------------------------------------------------------------------------------------

interface ArmDrawing {
  /** The arm with its hand. */
  arm: string
  /** The fist again, to paint over a handle that is drawn over the person. */
  grip: string
}

function arm(limbs: Limbs | undefined, color: ColorKey, straightFlexSide: Side, profiles: [Profile, Profile, Profile?], context: HandContext): ArmDrawing {
  if (!limbs?.shoulder || !limbs.elbow || !limbs.hand) return { arm: '', grip: '' }
  const flexSide = foldSide(limbs.shoulder, limbs.elbow, limbs.hand, straightFlexSide)
  const upper = partData(part(limbs.shoulder, limbs.elbow, profiles[0], flexSide))
  const cap = profiles[2] ? outlined([partData(part(limbs.shoulder, mix(limbs.shoulder, limbs.elbow, CAP_LENGTH), profiles[2], flexSide))], color) : ''
  const fore = partData(part(limbs.elbow, limbs.hand, profiles[1], flexSide))
  const { data: handData, isOver } = hand(limbs, context)
  const isCreased = jointAngle(limbs.shoulder, limbs.elbow, limbs.hand) < CREASE_ANGLE
  return {
    arm: isCreased ? outlined([upper], color) + cap + outlined([fore, handData], color) : outlined([upper, fore, handData], color) + cap,
    grip: isOver ? outlined([handData], color) : '',
  }
}

interface LegColors extends ShoeColors {
  skin: ColorKey
}

interface LegDrawing {
  /** Thigh, lower leg and shoe. */
  leg: string
  /** Path data for the top of the thigh, covered by the shorts. */
  shortsLeg: string
}

/** How far down the thigh the shorts reach. */
const SHORTS_LENGTH = 0.44

function leg(hip: Point, limbs: Limbs | undefined, colors: LegColors, straightFlexSide: Side, profiles: [Profile, Profile], defaultToes: Toes): LegDrawing {
  if (!limbs?.knee || !limbs.ankle) return { leg: '', shortsLeg: '' }
  const root = limbs.hip ?? hip
  const flexSide = foldSide(root, limbs.knee, limbs.ankle, straightFlexSide)
  const thigh = part(root, limbs.knee, profiles[0], flexSide)
  const shin = partData(part(limbs.knee, limbs.ankle, profiles[1], flexSide))
  const isCreased = jointAngle(root, limbs.knee, limbs.ankle) < CREASE_ANGLE
  const skin = isCreased ? outlined([partData(thigh)], colors.skin) + outlined([shin], colors.skin) : outlined([partData(thigh), shin], colors.skin)
  return { leg: skin + shoe(limbs.ankle, limbs.toes ?? defaultToes, colors, limbs.footAngle), shortsLeg: partStartData(thigh, SHORTS_LENGTH) }
}

// ---------------------------------------------------------------------------------------------------
// Side view
// ---------------------------------------------------------------------------------------------------

/**
 * The trunk seen from the side, going down the front from the throat, round under the pelvis and up
 * the back. Each point is [share of the way from hip (0) to neck (1), extra px toward the neck, px
 * toward the chest side]. The pelvis hangs behind the hip joint, so the glutes stand out past the
 * hamstring and the belly runs flush into the thigh.
 */
const TRUNK: [number, number, number][] = [
  [1, 2, 4.5], // throat
  [0.93, 0, 11.4], // collarbone
  [0.71, 0, 16.6], // chest
  [0.52, 0, 13.4], // lower ribs
  [0.22, 0, 10.4], // waistband, front
  [0, 0, 10], // lower belly
  [0, -8, 6.6],
  [0, -9.6, -2], // under the pelvis
  [0, -6.4, -10.2],
  [0, 1.5, -13], // glutes
  [0.22, 0, -9.2], // waistband, back
  [0.5, 0, -11],
  [0.76, 0, -14.6], // shoulder blade
  [0.98, 0, -10.2], // trapezius
  [1, 4, -5.4],
]
const WAIST_FRONT = 4
const WAIST_BACK = 10
const NECK_WIDTHS: [number, number] = [13, 10]

/** A straight tapering shape with round ends, for the neck. */
function taperData(from: Point, to: Point, startWidth: number, endWidth: number): string {
  const profile: Profile = { rootRadius: startWidth / 2, tipRadius: endWidth / 2, flex: [1 / 3, startWidth / 2 - (startWidth - endWidth) / 6, 2 / 3, endWidth / 2 + (startWidth - endWidth) / 6], extend: [0, 0, 0, 0] }
  profile.extend = profile.flex
  return partData(part(from, to, profile, 1))
}

/** The side-view trunk with the neck, and the part of it the shorts cover. */
function sideTrunk(body: Body, chest: Side): { trunk: string; shortsSeat: string } {
  const spine = sub(body.neck, body.hip)
  const up = unit(spine)
  const front = times(normal(up), chest)
  const loop = smoothLoop(TRUNK.map(([share, extra, out]) => add(add(mix(body.hip, body.neck, share), times(up, extra)), times(front, out))))
  const seat = loop.slice(WAIST_FRONT, WAIST_BACK)
  const neckBase = add(body.neck, times(front, -0.8))
  return { trunk: loopData(loop) + taperData(neckBase, add(body.head, times(front, HEAD_FORWARD * 0.6)), ...NECK_WIDTHS), shortsSeat: loopData([...seat, [seat[seat.length - 1][3], seat[seat.length - 1][3], seat[0][0], seat[0][0]]]) }
}

/**
 * The head in profile: [px toward the face, px toward the crown] from the head point. A small nose and
 * chin show which way the person looks without drawing a face.
 */
const HEAD: Point[] = [
  [0.4, 12.6],
  [7.4, 9],
  [10, 3.4],
  [10.6, 0.2],
  [12.8, -2.6], // nose
  [10, -4.6],
  [9.2, -9],
  [5.4, -11.6], // chin
  [-1.5, -9.4], // jaw
  [-7.6, -8.2],
  [-10.6, -1],
  [-8.2, 8.2],
]

/** Short hair over the crown and the back of the head, in the same coordinates as `HEAD`. */
const HAIR: Point[] = [
  [7.4, 9],
  [0.4, 12.6],
  [-8.2, 8.2],
  [-10.6, -1],
  [-8.2, -7],
  [-5.4, -3.4],
  [-3.6, 1.6],
  [1.6, 4.6],
  [6, 6],
]

/** The head sits a little in front of the spine, as it does on a person, and is drawn a touch larger than the bare joints suggest. */
const HEAD_FORWARD = 1.5
const HEAD_SIZE = 1.06

function sideHead(body: Body, chest: Side): string {
  const up = unit(sub(body.head, body.neck))
  const front = times(normal(up), chest)
  const center = add(body.head, times(front, HEAD_FORWARD))
  const shape = (points: Point[]) => loopData(smoothLoop(points.map(([forward, above]) => add(add(center, times(front, forward * HEAD_SIZE)), times(up, above * HEAD_SIZE)))))
  return outlined([shape(HEAD)], 'body') + outlined([shape(HAIR)], 'shorts')
}

/**
 * Knees only fold one way, so the turn from thigh to shin tells whether the person is drawn as they
 * stand facing right (positive) or mirrored (negative), whatever the pose. 0 when no knee is bent.
 */
export function kneeTurn(pose: Pose): number {
  let turn = 0
  for (const limbs of [pose.body.near, pose.body.far]) {
    if (!limbs?.knee || !limbs.ankle) continue
    const root = limbs.hip ?? pose.body.hip
    if (jointAngle(root, limbs.knee, limbs.ankle) > STRAIGHT_ANGLE) continue
    turn += Math.sign(cross(sub(limbs.knee, root), sub(limbs.ankle, limbs.knee)))
  }
  return turn
}

/**
 * Which side of the hip→neck line the chest is on: +1 for a person facing right when standing.
 * `otherTurn` is the knee turn of the figure's other pose, for a pose whose own legs are straight.
 */
export function chestSide(pose: Pose, otherTurn = 0): Side {
  const { body } = pose
  const up = unit(sub(body.neck, body.hip))
  if (pose.chest) {
    const wanted: Record<NonNullable<Pose['chest']>, Point> = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }
    return dot(normal(up), wanted[pose.chest]) >= 0 ? 1 : -1
  }
  const turn = kneeTurn(pose) || otherTurn
  if (turn !== 0) return turn > 0 ? 1 : -1
  const toes = body.near.toes ?? body.far?.toes
  return toes === 'left' && up[1] < -0.5 ? -1 : 1
}

/** An upper arm reaching this far (px) past the shoulder toward the head counts as raised. */
const RAISED_REACH = 8

/**
 * Whether the near arm is lifted beside the head (a press lockout, a dead hang, hands behind the head).
 * The head is then drawn over the arm, so the face stays visible instead of hiding behind the biceps.
 */
function isArmRaised(body: Body): boolean {
  const { shoulder, elbow } = body.near
  if (!shoulder || !elbow) return false
  return dot(sub(elbow, shoulder), unit(sub(body.head, body.neck))) > RAISED_REACH
}

/** The person in the layers a side-view pose is built from, back to front. */
export interface BodyLayers {
  /** Far arm and far leg, behind everything. */
  behind: string
  trunk: string
  /** Near leg and shorts: over things in the `middle` layer. */
  front: string
  /** Head and near arm, in the order they overlap. */
  top: string
  /** Fists that close over equipment in the `front` layer. */
  grip: string
}

export function drawSideBody(pose: Pose, otherTurn = 0): BodyLayers {
  const { body } = pose
  const chest = chestSide(pose, otherTurn)
  const equipment = pose.equipment ?? []
  const front = times(normal(unit(sub(body.neck, body.hip))), chest)
  const direction: Side = Math.abs(front[0]) > 0.3 ? (front[0] > 0 ? 1 : -1) : body.head[0] >= body.hip[0] ? 1 : -1
  const context: HandContext = { equipment, floor: pose.ground, direction }
  // A straight arm hanging down has the biceps in front; a straight leg has the hamstring behind.
  const armSide: Side = chest === 1 ? -1 : 1
  const legSide: Side = chest
  const farArm = arm(body.far, 'farArm', armSide, [UPPER_ARM, FOREARM, SHOULDER_CAP], context)
  const nearArm = arm(body.near, 'arm', armSide, [UPPER_ARM, FOREARM, SHOULDER_CAP], context)
  const farLeg = leg(body.hip, body.far, { skin: 'farLeg', upper: 'farShorts', sole: 'farLeg' }, legSide, [THIGH, SHIN], 'right')
  const nearLeg = leg(body.hip, body.near, { skin: 'body', upper: 'shorts', sole: 'body' }, legSide, [THIGH, SHIN], 'right')
  const { trunk, shortsSeat } = sideTrunk(body, chest)
  const head = sideHead(body, chest)
  return {
    behind: farArm.arm + farLeg.leg + outlined([farLeg.shortsLeg], 'farShorts'),
    trunk: outlined([trunk], 'body'),
    front: nearLeg.leg + outlined([shortsSeat, nearLeg.shortsLeg], 'shorts'),
    top: isArmRaised(body) ? nearArm.arm + head : head + nearArm.arm,
    grip: nearArm.grip,
  }
}

// ---------------------------------------------------------------------------------------------------
// Front view
// ---------------------------------------------------------------------------------------------------

const FRONT_HEAD: Point[] = [
  [0, 12.6],
  [6.6, 10],
  [9.8, 3],
  [8.8, -4.6],
  [4.6, -10.6],
  [0, -12],
  [-4.6, -10.6],
  [-8.8, -4.6],
  [-9.8, 3],
  [-6.6, 10],
]

const FRONT_HAIR: Point[] = [
  [-9.8, 1.5],
  [-6.6, 10],
  [0, 12.6],
  [6.6, 10],
  [9.8, 1.5],
  [7, 6.4],
  [0, 8.4],
  [-7, 6.4],
]

/** Half the width of the pelvis outside the hip joint, and the default joints of a front view. */
const HIP_FLARE = 7.6
const DEFAULT_SHOULDER: Point = [15, 8]
const DEFAULT_HIP = 9

/** One side of the front-view trunk, from the neck out along the trapezius and down to the crotch. */
function frontFlank(neck: Point, shoulder: Point, hip: Point, up: Point, out: Point): Point[] {
  const pelvis = add(hip, times(out, HIP_FLARE))
  const flank = (share: number, outward: number) => add(mix(shoulder, pelvis, share), times(out, outward))
  return [
    add(add(neck, times(out, 5)), times(up, 8)),
    add(mix(neck, shoulder, 0.5), times(up, 5)), // trapezius
    add(add(shoulder, times(up, 5.4)), times(out, 2.5)),
    flank(0.2, 0.5), // lats, under the armpit
    flank(0.5, -1.6),
    flank(0.76, -2.8), // waistband
    flank(1, 0),
    add(add(hip, times(out, 3)), times(up, -8.5)),
  ]
}

const FRONT_WAIST = 5

export function drawFrontBody(pose: Pose): string {
  const { body } = pose
  const equipment = pose.equipment ?? []
  const nearShoulder = body.near.shoulder ?? add(body.neck, DEFAULT_SHOULDER)
  const farShoulder = body.far?.shoulder ?? add(body.neck, [-DEFAULT_SHOULDER[0], DEFAULT_SHOULDER[1]])
  const nearHip = body.near.hip ?? add(body.hip, [DEFAULT_HIP, 0])
  const farHip = body.far?.hip ?? add(body.hip, [-DEFAULT_HIP, 0])
  const up = unit(sub(body.neck, mix(nearHip, farHip, 0.5)))
  const out = unit(sub(nearShoulder, farShoulder), [1, 0])
  const nearFlank = frontFlank(body.neck, nearShoulder, nearHip, up, out)
  const farFlank = frontFlank(body.neck, farShoulder, farHip, up, times(out, -1))
  const loop = smoothLoop([...nearFlank, ...farFlank.reverse()])
  // The shorts: both flanks from the waistband down, joined across the waist.
  const count = nearFlank.length
  const seat = loop.slice(FRONT_WAIST, 2 * count - FRONT_WAIST - 1)
  const waistline: Cubic = [seat[seat.length - 1][3], seat[seat.length - 1][3], seat[0][0], seat[0][0]]
  const context: HandContext = { equipment, floor: undefined, direction: 1 }
  const skin: LegColors = { skin: 'body', upper: 'shorts', sole: 'body' }
  const nearLeg = leg(body.hip, { ...body.near, hip: nearHip }, skin, -1, [FRONT_THIGH, FRONT_SHIN], 'front')
  const farLeg = leg(body.hip, { ...body.far, hip: farHip }, skin, 1, [FRONT_THIGH, FRONT_SHIN], 'front')
  const nearArm = arm(body.near, 'arm', 1, [FRONT_UPPER_ARM, FOREARM], context)
  const farArm = arm(body.far, 'arm', -1, [FRONT_UPPER_ARM, FOREARM], context)
  const headUp = unit(sub(body.head, body.neck))
  const headOut = normal(headUp)
  const head = loopData(smoothLoop(FRONT_HEAD.map(([across, above]) => add(add(body.head, times(headOut, across)), times(headUp, above)))))
  const hair = loopData(smoothLoop(FRONT_HAIR.map(([across, above]) => add(add(body.head, times(headOut, across)), times(headUp, above)))))
  return (
    farLeg.leg +
    nearLeg.leg +
    outlined([loopData(loop) + taperData(body.neck, body.head, 13, 11)], 'body') +
    outlined([loopData([...seat, waistline]), farLeg.shortsLeg, nearLeg.shortsLeg], 'shorts') +
    outlined([head], 'body') +
    outlined([hair], 'shorts') +
    farArm.arm +
    nearArm.arm
  )
}

/** Fists of a front-view pose that close over equipment drawn over the person. */
export function frontGrips(pose: Pose): string {
  const context: HandContext = { equipment: pose.equipment ?? [], floor: undefined, direction: 1 }
  return arm(pose.body.near, 'arm', 1, [FRONT_UPPER_ARM, FOREARM], context).grip + arm(pose.body.far, 'arm', -1, [FRONT_UPPER_ARM, FOREARM], context).grip
}

